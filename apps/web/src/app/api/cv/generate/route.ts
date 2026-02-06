import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { NextResponse } from 'next/server';
import { createHash } from 'crypto';
import { generateTailoredCv } from '@/lib/llm/generate-cv';
import { renderCvPdf } from '@/lib/pdf/render-cv';

const MAX_JOB_TEXT_LENGTH = 15_000;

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
    const { url, pageTitle, jobText } = body as {
      url: string;
      pageTitle?: string;
      jobText: string;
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

    // 4. Check cache: existing generated CV for same user + url within 24h
    const urlHash = hashUrl(url);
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
        .select('id, job_record_id')
        .eq('job_record_id', existingJob.id)
        .single();

      if (existingGenCv) {
        return NextResponse.json({
          success: true,
          jobRecordId: existingJob.id,
          generatedCvId: existingGenCv.id,
          cached: true,
        });
      }
    }

    // 5. Truncate job text
    const truncatedJobText = jobText.slice(0, MAX_JOB_TEXT_LENGTH);
    const domain = extractDomain(url);

    // 6. Create job_record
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
        // Unique constraint violation — find the existing one
        const { data: existing } = await supabase
          .from('job_records')
          .select('id')
          .eq('user_id', user.id)
          .eq('url_hash', urlHash)
          .single();

        if (existing) {
          // Update the job text
          await supabase
            .from('job_records')
            .update({
              job_text: truncatedJobText,
              page_title: pageTitle || null,
            })
            .eq('id', existing.id);

          // Continue with this record
          return await generateAndStore(
            supabase,
            user.id,
            existing.id,
            referenceCv.extracted_text,
            truncatedJobText,
            url,
            pageTitle
          );
        }
      }

      console.error('Job record insert error:', jobInsertError);
      return NextResponse.json(
        { error: 'Failed to create job record' },
        { status: 500 }
      );
    }

    // 7. Generate tailored CV
    return await generateAndStore(
      supabase,
      user.id,
      jobRecord.id,
      referenceCv.extracted_text,
      truncatedJobText,
      url,
      pageTitle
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

async function generateAndStore(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  jobRecordId: string,
  referenceText: string,
  jobText: string,
  url?: string,
  pageTitle?: string
) {
  // Generate tailored CV content via LLM
  const tailoredCv = await generateTailoredCv(
    referenceText,
    jobText,
    url,
    pageTitle
  );

  // Render PDF
  const pdfBuffer = await renderCvPdf(tailoredCv);

  // Upload generated PDF to storage
  const admin = createAdminClient();
  const storagePath = `${userId}/generated/${jobRecordId}.pdf`;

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

  // Create generated_cvs record
  const { data: generatedCv, error: genInsertError } = await supabase
    .from('generated_cvs')
    .insert({
      user_id: userId,
      job_record_id: jobRecordId,
      file_path: storagePath,
      summary_json: tailoredCv,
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

  // Update job_record with result_json (optional metadata)
  await supabase
    .from('job_records')
    .update({
      result_json: {
        matchScore: tailoredCv.matchScore,
        targetRoleTitle: tailoredCv.targetRoleTitle,
        generatedCvId: generatedCv.id,
      },
    })
    .eq('id', jobRecordId);

  return NextResponse.json({
    success: true,
    jobRecordId,
    generatedCvId: generatedCv.id,
    cached: false,
  });
}
