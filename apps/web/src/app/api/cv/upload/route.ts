import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { NextResponse } from 'next/server';
import { PDFParse } from 'pdf-parse';
import { randomUUID } from 'crypto';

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

    // 2. Parse multipart form
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file || file.type !== 'application/pdf') {
      return NextResponse.json(
        { error: 'Please upload a valid PDF file' },
        { status: 400 }
      );
    }

    // 3. Read file buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // 4. Extract text from PDF
    let extractedText: string;
    try {
      const pdf = new PDFParse({ data: new Uint8Array(buffer) });
      const textResult = await pdf.getText();
      extractedText = textResult.text;
      await pdf.destroy();
    } catch {
      return NextResponse.json(
        { error: 'Failed to extract text from PDF. Is this a valid PDF?' },
        { status: 400 }
      );
    }

    if (!extractedText || extractedText.trim().length < 50) {
      return NextResponse.json(
        {
          error:
            'Could not extract meaningful text from this PDF. It may be image-based.',
        },
        { status: 400 }
      );
    }

    // 5. Upload to Supabase Storage (using admin to bypass RLS on storage)
    const admin = createAdminClient();
    const fileId = randomUUID();
    const storagePath = `${user.id}/reference/${fileId}.pdf`;

    const { error: uploadError } = await admin.storage
      .from('cvs')
      .upload(storagePath, buffer, {
        contentType: 'application/pdf',
        upsert: false,
      });

    if (uploadError) {
      console.error('Storage upload error:', uploadError);
      return NextResponse.json(
        { error: 'Failed to upload file to storage' },
        { status: 500 }
      );
    }

    // 6. Upsert into cvs table (1 reference CV per user; overwrite allowed)
    // First, check if user already has a CV
    const { data: existingCv } = await supabase
      .from('cvs')
      .select('id, file_path')
      .eq('user_id', user.id)
      .single();

    if (existingCv) {
      // Delete old file from storage
      await admin.storage.from('cvs').remove([existingCv.file_path]);

      // Update existing record
      const { error: updateError } = await supabase
        .from('cvs')
        .update({
          file_path: storagePath,
          extracted_text: extractedText,
        })
        .eq('id', existingCv.id);

      if (updateError) {
        console.error('CV update error:', updateError);
        return NextResponse.json(
          { error: 'Failed to update CV record' },
          { status: 500 }
        );
      }
    } else {
      // Insert new record
      const { error: insertError } = await supabase.from('cvs').insert({
        user_id: user.id,
        file_path: storagePath,
        extracted_text: extractedText,
      });

      if (insertError) {
        console.error('CV insert error:', insertError);
        return NextResponse.json(
          { error: 'Failed to save CV record' },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Reference CV uploaded and processed successfully',
      textLength: extractedText.length,
    });
  } catch (error) {
    console.error('CV upload error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
