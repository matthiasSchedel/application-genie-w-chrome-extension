import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';
import type { TailoredCvOutput } from '@application-genie/shared';

/**
 * GET /api/cv/changes?cvId={newCvId}&prevCvId={oldCvId}
 *
 * Returns 3-5 human-readable bullet highlights describing what changed
 * between two generated CV versions. Uses simple heuristics, no heavy diff.
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const cvId = request.nextUrl.searchParams.get('cvId');
    const prevCvId = request.nextUrl.searchParams.get('prevCvId');

    if (!cvId || !prevCvId) {
      return NextResponse.json(
        { error: 'cvId and prevCvId are required' },
        { status: 400 }
      );
    }

    // Fetch both CVs
    const { data: newCv } = await supabase
      .from('generated_cvs')
      .select('summary_json, version')
      .eq('id', cvId)
      .eq('user_id', user.id)
      .single();

    const { data: oldCv } = await supabase
      .from('generated_cvs')
      .select('summary_json, version')
      .eq('id', prevCvId)
      .eq('user_id', user.id)
      .single();

    if (!newCv || !oldCv) {
      return NextResponse.json(
        { error: 'One or both CV versions not found' },
        { status: 404 }
      );
    }

    const newJson = newCv.summary_json as TailoredCvOutput | null;
    const oldJson = oldCv.summary_json as TailoredCvOutput | null;

    if (!newJson || !oldJson) {
      return NextResponse.json({
        changes: ['CV data unavailable for comparison.'],
      });
    }

    const changes: string[] = [];

    // 1. Score changes
    if (
      newJson.matchScore != null &&
      oldJson.matchScore != null &&
      newJson.matchScore !== oldJson.matchScore
    ) {
      const delta = newJson.matchScore - oldJson.matchScore;
      const direction = delta > 0 ? 'increased' : 'decreased';
      changes.push(
        `Match score ${direction} from ${oldJson.matchScore}% to ${newJson.matchScore}% (${delta > 0 ? '+' : ''}${delta})`
      );
    }

    if (
      newJson.fitScore != null &&
      oldJson.fitScore != null &&
      newJson.fitScore !== oldJson.fitScore
    ) {
      const delta = newJson.fitScore - oldJson.fitScore;
      const direction = delta > 0 ? 'increased' : 'decreased';
      changes.push(
        `Fit score ${direction} from ${oldJson.fitScore}/10 to ${newJson.fitScore}/10`
      );
    }

    // 2. Skills diff
    const oldSkills = new Set(oldJson.skills || []);
    const newSkills = new Set(newJson.skills || []);
    const addedSkills = [...newSkills].filter((s) => !oldSkills.has(s));
    const removedSkills = [...oldSkills].filter((s) => !newSkills.has(s));

    if (addedSkills.length > 0) {
      changes.push(`Added skill${addedSkills.length > 1 ? 's' : ''}: ${addedSkills.slice(0, 3).join(', ')}`);
    }
    if (removedSkills.length > 0) {
      changes.push(`Removed skill${removedSkills.length > 1 ? 's' : ''}: ${removedSkills.slice(0, 3).join(', ')}`);
    }

    // 3. Summary rewrite detection
    if (newJson.summary && oldJson.summary) {
      const oldFirst50 = oldJson.summary.slice(0, 50);
      const newFirst50 = newJson.summary.slice(0, 50);
      if (oldFirst50 !== newFirst50) {
        changes.push('Professional summary rewritten');
      }
    }

    // 4. Experience bullet changes (simple: count new bullets across all companies)
    const oldBullets = new Set(
      (oldJson.experience || []).flatMap((e) => e.bullets)
    );
    const newBullets = (newJson.experience || []).flatMap((e) => e.bullets);
    const addedBullets = newBullets.filter((b) => !oldBullets.has(b));

    if (addedBullets.length > 0) {
      // Pick the most interesting new bullet (longest one)
      const best = addedBullets.sort((a, b) => b.length - a.length)[0];
      const truncated =
        best.length > 60 ? best.slice(0, 60) + '...' : best;
      changes.push(`New/reframed bullet: "${truncated}"`);
    }

    // 5. Target role title changed
    if (
      newJson.targetRoleTitle &&
      oldJson.targetRoleTitle &&
      newJson.targetRoleTitle !== oldJson.targetRoleTitle
    ) {
      changes.push(
        `Role title changed from "${oldJson.targetRoleTitle}" to "${newJson.targetRoleTitle}"`
      );
    }

    // Limit to 5 highlights
    return NextResponse.json({
      changes: changes.slice(0, 5),
    });
  } catch (error) {
    console.error('CV changes error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
