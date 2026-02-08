import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { NextResponse } from 'next/server';
import { renderCvPdf } from '@/lib/pdf/render-cv';
import type { TailoredCvOutput } from '@application-genie/shared';
import { TEMPLATE_NAMES } from '@application-genie/shared';

/**
 * POST /api/cv/rerender — Re-render an existing generated CV with a different template.
 * No LLM call — just re-renders the PDF from stored summary_json.
 *
 * Body: { generatedCvId: string, template: string }
 */
export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { generatedCvId, template } = body as {
      generatedCvId: string;
      template: string;
    };

    if (!generatedCvId || !template) {
      return NextResponse.json(
        { error: 'generatedCvId and template are required' },
        { status: 400 }
      );
    }

    if (!TEMPLATE_NAMES.includes(template as typeof TEMPLATE_NAMES[number])) {
      return NextResponse.json(
        { error: `Invalid template. Valid options: ${TEMPLATE_NAMES.join(', ')}` },
        { status: 400 }
      );
    }

    // Fetch the generated CV record (ownership enforced by RLS)
    const { data: genCv, error: fetchError } = await supabase
      .from('generated_cvs')
      .select('*')
      .eq('id', generatedCvId)
      .single();

    if (fetchError || !genCv) {
      return NextResponse.json(
        { error: 'Generated CV not found' },
        { status: 404 }
      );
    }

    const summaryJson = genCv.summary_json as TailoredCvOutput | null;
    if (!summaryJson) {
      return NextResponse.json(
        { error: 'No CV data to re-render' },
        { status: 400 }
      );
    }

    // Fetch user profile for contact info
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('full_name, phone, location, profile_image_url, links')
      .eq('user_id', user.id)
      .single();

    // Update templateUsed in the data
    const updatedData: TailoredCvOutput = {
      ...summaryJson,
      templateUsed: template,
    };

    // Render PDF with new template
    const pdfBuffer = await renderCvPdf(
      updatedData,
      template,
      profile || undefined
    );

    // Overwrite existing PDF in storage
    const admin = createAdminClient();
    const { error: uploadError } = await admin.storage
      .from('cvs')
      .upload(genCv.file_path, pdfBuffer, {
        contentType: 'application/pdf',
        upsert: true,
      });

    if (uploadError) {
      console.error('PDF re-upload error:', uploadError);
      return NextResponse.json(
        { error: 'Failed to upload re-rendered PDF' },
        { status: 500 }
      );
    }

    // Update the generated_cvs record with new summary_json (includes templateUsed)
    const { error: updateError } = await supabase
      .from('generated_cvs')
      .update({ summary_json: updatedData })
      .eq('id', generatedCvId);

    if (updateError) {
      console.error('Generated CV update error:', updateError);
    }

    return NextResponse.json({
      success: true,
      generatedCvId,
      template,
    });
  } catch (error) {
    console.error('CV re-render error:', error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    );
  }
}
