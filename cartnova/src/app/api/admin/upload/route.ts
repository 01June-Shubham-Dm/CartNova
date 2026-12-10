import { adminJson, requireAdmin } from '@/lib/auth';
import { recordSecurityEvent } from '@/lib/admin-security';
import { createServiceSupabaseClient } from '@/lib/supabase/server';

const ALLOWED_IMAGE_MIME = new Map<string, string>([
  ['image/jpeg', 'jpg'],
  ['image/jpg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
]);

export async function POST(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.authorized) {
    return adminJson({ error: auth.error }, auth.status);
  }

  const supabase = createServiceSupabaseClient();
  if (!supabase) {
    return adminJson(
      { error: 'Direct image upload requires Supabase Storage; paste an https:// image URL in Demo Mode.' },
      400,
      request,
      auth.session
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return adminJson({ error: 'No image file provided.' }, 400, request, auth.session);
    }

    const safeExt = ALLOWED_IMAGE_MIME.get(file.type.toLowerCase());
    if (!safeExt) {
      return adminJson(
        { error: 'Only JPEG, PNG, and WebP images are permitted.' },
        400,
        request,
        auth.session
      );
    }

    if (file.size > 5 * 1024 * 1024) {
      return adminJson({ error: 'Image must be smaller than 5MB.' }, 400, request, auth.session);
    }

    const fileName = `products/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`;
    const arrayBuffer = await file.arrayBuffer();

    const { error: uploadError } = await supabase.storage
      .from('product-images')
      .upload(fileName, arrayBuffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      return adminJson({ error: 'Could not upload image.' }, 500, request, auth.session);
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from('product-images').getPublicUrl(fileName);

    await recordSecurityEvent({
      eventType: 'ADMIN_IMAGE_UPLOADED',
      actorEmail: auth.user.email,
      request,
      status: 'success',
      detail: `Uploaded ${fileName}`,
    });

    return adminJson({ url: publicUrl }, 201, request, auth.session);
  } catch {
    return adminJson({ error: 'Image upload failed.' }, 500, request, auth.session);
  }
}
