import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { NextResponse } from 'next/server';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Auth check
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Look up the generated CV record (RLS ensures user can only access their own)
    const { data: genCv, error } = await supabase
      .from('generated_cvs')
      .select('file_path, job_record_id')
      .eq('id', id)
      .single();

    if (error || !genCv) {
      return NextResponse.json(
        { error: 'Generated CV not found' },
        { status: 404 }
      );
    }

    // Create signed URL using admin client
    const admin = createAdminClient();
    const { data: signedUrl, error: signError } = await admin.storage
      .from('cvs')
      .createSignedUrl(genCv.file_path, 60 * 5); // 5 minute expiry

    if (signError || !signedUrl) {
      console.error('Signed URL error:', signError);
      return NextResponse.json(
        { error: 'Failed to generate download URL' },
        { status: 500 }
      );
    }

    return NextResponse.redirect(signedUrl.signedUrl);
  } catch (error) {
    console.error('Download error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
