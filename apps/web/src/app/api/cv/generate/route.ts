import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { NextResponse } from 'next/server';
import { createHash } from 'crypto';
import { extractRequirementsAndGrounding } from '@/lib/llm/extract-requirements';
import { generateOptimizationStrategy } from '@/lib/llm/optimize-strategy';
import { generateDocument } from '@/lib/llm/generate-document';
import { fullCritique } from '@/lib/llm/auto-critique';
import { refineDocument } from '@/lib/llm/refine-document';
import { computeMatchScore } from '@/lib/llm/compute-score';
import { renderCvPdf } from '@/lib/pdf/render-cv';
import type {
  TailoredCvOutput,
  UserProfile,
  QualityChecks,
  OptimizationStrategy,
  OptimizationPrefs,
} from '@application-genie/shared';
import {
  buildOptimizationPrefsSummary,
  buildGoalEmphasisInstructions,
} from '@application-genie/shared';

const MAX_JOB_TEXT_LENGTH = 15_000;
const QUALITY_THRESHOLD = 8;
const MAX_REFINEMENT_ITERATIONS = 2;

function hashUrl(url: string): string {
  return createHash('sha256').update(url.toLowerCase().trim()).digest('hex');
}

function extractDomain(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return 'unknown';
  }
}

export async function POST(request: Request) {
  try {
    // 1. Auth check
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 2. Parse body
    const body = await request.json();
    const { url, pageTitle, jobText, force, jobRecordId: existingJobRecordId } = body as {
      url: string;
      pageTitle?: string;
      jobText: string;
      /** When true, skip cache and create a new version */
      force?: boolean;
      /** Pass existing job record ID to regenerate for that job */
      jobRecordId?: string;
    };

    if (!url || !jobText) {
      return NextResponse.json(
        { error: 'URL and job text are required' },
        { status: 400 }
      );
    }

    // 3. Check that reference CV exists
    const { data: referenceCv, error: cvError } = await supabase
      .from('cvs')
      .select('id, extracted_text')
      .eq('user_id', user.id)
      .single();

    if (cvError || !referenceCv) {
      return NextResponse.json(
        { error: 'Please upload a reference CV first' },
        { status: 400 }
      );
    }

    if (!referenceCv.extracted_text) {
      return NextResponse.json(
        { error: 'Reference CV has no extracted text. Please re-upload.' },
        { status: 400 }
      );
    }

    // 4. Fetch user profile for context and template preference
    const { data: userProfile } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('user_id', user.id)
      .single();

    // 5. Check cache: existing generated CV for same user + url within 24h
    //    Skip cache when force=true (regeneration flow)
    const urlHash = hashUrl(url);

    if (!force) {
      const twentyFourHoursAgo = new Date(
        Date.now() - 24 * 60 * 60 * 1000
      ).toISOString();

      const { data: existingJob } = await supabase
        .from('job_records')
        .select('id')
        .eq('user_id', user.id)
        .eq('url_hash', urlHash)
        .gte('created_at', twentyFourHoursAgo)
        .single();

      if (existingJob) {
        const { data: existingGenCv } = await supabase
          .from('generated_cvs')
          .select('id, job_record_id, summary_json')
          .eq('job_record_id', existingJob.id)
          .order('version', { ascending: false })
          .limit(1)
          .single();

        if (existingGenCv) {
          const sj = existingGenCv.summary_json as Record<string, unknown> | null;
          const opt = sj?.optimization as OptimizationStrategy | undefined;
          return NextResponse.json({
            success: true,
            jobRecordId: existingJob.id,
            generatedCvId: existingGenCv.id,
            cached: true,
            summary: sj
              ? {
                  matchScore: sj.matchScore,
                  fitScore: sj.fitScore,
                  strengths: opt?.strengths?.slice(0, 2),
                  gaps: opt?.gaps?.slice(0, 2),
                  targetRoleTitle: sj.targetRoleTitle,
                  notesForUser: sj.notesForUser,
                  summary: sj.summary,
                }
              : undefined,
          });
        }
      }
    }

    // 6. Truncate job text
    const truncatedJobText = jobText.slice(0, MAX_JOB_TEXT_LENGTH);
    const domain = extractDomain(url);

    // 6b. If force-regenerating with an existing job record, reuse it
    if (force && existingJobRecordId) {
      return await generateAndStore(
        supabase,
        user.id,
        existingJobRecordId,
        referenceCv.extracted_text,
        truncatedJobText,
        url,
        pageTitle,
        userProfile
      );
    }

    // 7. Create job_record
    const { data: jobRecord, error: jobInsertError } = await supabase
      .from('job_records')
      .insert({
        user_id: user.id,
        url,
        url_hash: urlHash,
        page_title: pageTitle || null,
        domain,
        job_text: truncatedJobText,
      })
      .select('id')
      .single();

    if (jobInsertError) {
      // If duplicate (same user + url_hash), upsert approach
      if (jobInsertError.code === '23505') {
        const { data: existing } = await supabase
          .from('job_records')
          .select('id')
          .eq('user_id', user.id)
          .eq('url_hash', urlHash)
          .single();

        if (existing) {
          await supabase
            .from('job_records')
            .update({
              job_text: truncatedJobText,
              page_title: pageTitle || null,
            })
            .eq('id', existing.id);

          return await generateAndStore(
            supabase,
            user.id,
            existing.id,
            referenceCv.extracted_text,
            truncatedJobText,
            url,
            pageTitle,
            userProfile
          );
        }
      }

      console.error('Job record insert error:', jobInsertError);
      return NextResponse.json(
        { error: 'Failed to create job record' },
        { status: 500 }
      );
    }

    // 8. Generate tailored CV (5-phase pipeline)
    return await generateAndStore(
      supabase,
      user.id,
      jobRecord.id,
      referenceCv.extracted_text,
      truncatedJobText,
      url,
      pageTitle,
      userProfile
    );
  } catch (error) {
    console.error('CV generation error:', error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    );
  }
}

interface KnowledgeEntry {
  question: string;
  answer: string;
  category: string;
}

function formatKnowledgeForPrompt(
  knowledge: KnowledgeEntry[],
  plan: string
): { candidateKnowledge?: string; guidanceSection?: string } {
  if (knowledge.length === 0) return {};

  // For FREE: exclude guidance category
  // For STANDARD/PREMIUM: include all
  const nonGuidance = knowledge.filter((k) => k.category !== 'guidance');
  const guidance = knowledge.filter((k) => k.category === 'guidance');

  let candidateKnowledge: string | undefined;
  if (nonGuidance.length > 0) {
    const grouped: Record<string, KnowledgeEntry[]> = {};
    for (const k of nonGuidance) {
      if (!grouped[k.category]) grouped[k.category] = [];
      grouped[k.category].push(k);
    }
    const lines = Object.entries(grouped)
      .map(
        ([cat, entries]) =>
          `[${cat}]\n${entries.map((e) => `Q: ${e.question}\nA: ${e.answer}`).join('\n\n')}`
      )
      .join('\n\n');
    candidateKnowledge = lines;
  }

  let guidanceSection: string | undefined;
  if (plan !== 'FREE' && guidance.length > 0) {
    guidanceSection = guidance
      .map((g) => `${g.question}: ${g.answer}`)
      .join('\n');
  }

  return { candidateKnowledge, guidanceSection };
}

async function generateAndStore(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  jobRecordId: string,
  referenceText: string,
  jobText: string,
  url?: string,
  pageTitle?: string,
  userProfile?: UserProfile | null
) {
  const template = userProfile?.preferred_template || 'DEFAULT_MODERN';
  let userContext = userProfile?.user_context || undefined;

  // ─── Enrich user context with optimization preferences ───
  const optPrefs = userProfile?.optimization_prefs as Partial<OptimizationPrefs> | null;
  if (optPrefs?.primaryGoal) {
    const prefsSummary = buildOptimizationPrefsSummary(optPrefs);
    const emphasisInstructions = buildGoalEmphasisInstructions(optPrefs);
    const prefsBlock = [prefsSummary, emphasisInstructions]
      .filter(Boolean)
      .join('\n');
    if (prefsBlock) {
      userContext = userContext
        ? `${userContext}\n\n${prefsBlock}`
        : prefsBlock;
    }
  }

  // ─── Fetch user plan ───
  const { data: planRow } = await supabase
    .from('user_plan')
    .select('plan')
    .eq('user_id', userId)
    .single();
  const plan = (planRow?.plan as string) || 'FREE';

  // ─── Fetch user knowledge ───
  const { data: knowledgeRows } = await supabase
    .from('user_knowledge')
    .select('question, answer, category')
    .eq('user_id', userId);

  const { candidateKnowledge, guidanceSection } = formatKnowledgeForPrompt(
    (knowledgeRows as KnowledgeEntry[]) || [],
    plan
  );

  // ─── Step 0: Create generation_runs record ───
  const { data: genRun } = await supabase
    .from('generation_runs')
    .insert({
      user_id: userId,
      job_record_id: jobRecordId,
      pipeline_version: 'v2',
      inputs_json: {
        referenceTextLength: referenceText.length,
        jobTextLength: jobText.length,
        hasUserContext: !!userContext,
        hasCandidateKnowledge: !!candidateKnowledge,
        hasGuidance: !!guidanceSection,
        plan,
      },
    })
    .select('id')
    .single();

  // ─── Phase 1+2 (LLM Call 1): Extract requirements + grounding ───
  const grounding = await extractRequirementsAndGrounding(
    referenceText,
    jobText,
    pageTitle
  );

  // ─── Phase 3 (LLM Call 2): Optimization strategy ───
  const optimization = await generateOptimizationStrategy(
    grounding,
    referenceText
  );

  // ─── Deterministic scoring (from Phase 1+2 grounding) ───
  const { matchScore, breakdown } = computeMatchScore(grounding);
  const fitScore = optimization.fitScore;

  // ─── Phase 4 (LLM Call 3): Document sections generation ───
  let documentJson = await generateDocument(
    referenceText,
    jobText,
    grounding,
    optimization,
    url,
    pageTitle,
    userContext,
    candidateKnowledge,
    guidanceSection
  );

  // ─── Phase 5: Auto-critique + refinement loop ───
  let qualityChecks: QualityChecks;
  {
    let critiqueResult = await fullCritique(documentJson);
    let iterations = 0;

    // Refinement loop: refine if below quality threshold, up to MAX iterations
    while (
      critiqueResult.overallQualityScore < QUALITY_THRESHOLD &&
      iterations < MAX_REFINEMENT_ITERATIONS
    ) {
      console.log(
        `Refinement iteration ${iterations + 1}: quality=${critiqueResult.overallQualityScore}/10, ` +
          `critical=${critiqueResult.feedback.filter((f) => f.severity === 'CRITICAL').length}, ` +
          `warnings=${critiqueResult.feedback.filter((f) => f.severity === 'WARNING').length}`
      );

      // Refine the document using critique feedback
      documentJson = await refineDocument(documentJson, critiqueResult.feedback);
      iterations++;

      // Re-critique the refined version
      critiqueResult = await fullCritique(documentJson);
    }

    qualityChecks = {
      finalQualityScore: critiqueResult.overallQualityScore,
      refinementIterations: iterations,
      critiqueFeedback: critiqueResult.feedback,
      flaggedBullets: critiqueResult.flaggedBullets,
    };
  }

  // ─── Build enriched CV output ───
  const contactInfo = userProfile
    ? {
        fullName: userProfile.full_name || undefined,
        phone: userProfile.phone || undefined,
        location: userProfile.location || undefined,
        links: userProfile.links || [],
      }
    : undefined;

  // Check profile completeness and append warning if needed
  const profileIncomplete =
    !userProfile ||
    !userProfile.full_name ||
    !userProfile.phone ||
    !userProfile.location ||
    !(userProfile.links && userProfile.links.length > 0);

  const notesForUser = [...(documentJson.notesForUser || [])];
  if (profileIncomplete) {
    notesForUser.push(
      'Your profile is incomplete — your CV was generated without full contact information. Update your settings for better results.'
    );
  }

  const enrichedCv: TailoredCvOutput = {
    ...documentJson,
    notesForUser,
    matchScore,
    fitScore,
    relevance: grounding,
    optimization,
    qualityChecks,
    contactInfo,
    templateUsed: template,
    pipelineVersion: 'v2',
  };

  // ─── Render PDF ───
  const pdfBuffer = await renderCvPdf(
    enrichedCv,
    template,
    userProfile || undefined
  );

  // ─── Compute next version number ───
  const { data: latestVersion } = await supabase
    .from('generated_cvs')
    .select('version')
    .eq('job_record_id', jobRecordId)
    .order('version', { ascending: false })
    .limit(1)
    .maybeSingle();

  const nextVersion = (latestVersion?.version ?? 0) + 1;

  // ─── Upload generated PDF to storage ───
  const admin = createAdminClient();
  const storagePath = `${userId}/generated/${jobRecordId}_v${nextVersion}.pdf`;

  const { error: uploadError } = await admin.storage
    .from('cvs')
    .upload(storagePath, pdfBuffer, {
      contentType: 'application/pdf',
      upsert: true,
    });

  if (uploadError) {
    console.error('Generated PDF upload error:', uploadError);
    return NextResponse.json(
      { error: 'Failed to upload generated PDF' },
      { status: 500 }
    );
  }

  // ─── Create generated_cvs record ───
  const { data: generatedCv, error: genInsertError } = await supabase
    .from('generated_cvs')
    .insert({
      user_id: userId,
      job_record_id: jobRecordId,
      file_path: storagePath,
      summary_json: enrichedCv,
      version: nextVersion,
    })
    .select('id')
    .single();

  if (genInsertError) {
    console.error('Generated CV insert error:', genInsertError);
    return NextResponse.json(
      { error: 'Failed to save generated CV record' },
      { status: 500 }
    );
  }

  // ─── Update generation_runs with generated_cv_id ───
  if (genRun?.id) {
    await supabase
      .from('generation_runs')
      .update({ generated_cv_id: generatedCv.id })
      .eq('id', genRun.id);
  }

  // ─── Update job_record with result_json ───
  await supabase
    .from('job_records')
    .update({
      result_json: {
        matchScore,
        fitScore,
        matchBreakdown: breakdown,
        targetRoleTitle: documentJson.targetRoleTitle,
        generatedCvId: generatedCv.id,
      },
    })
    .eq('id', jobRecordId);

  // ─── Return response (backward-compatible + new fields) ───
  return NextResponse.json({
    success: true,
    jobRecordId,
    generatedCvId: generatedCv.id,
    version: nextVersion,
    cached: false,
    summary: {
      matchScore,
      fitScore,
      strengths: optimization.strengths.slice(0, 2),
      gaps: optimization.gaps.slice(0, 2),
      matchBreakdown: breakdown,
      targetRoleTitle: documentJson.targetRoleTitle,
      notesForUser: enrichedCv.notesForUser,
      summary: documentJson.summary,
    },
  });
}
