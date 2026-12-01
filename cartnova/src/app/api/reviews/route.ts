import { NextResponse } from 'next/server';
import { getAuthSession } from '@/lib/auth';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  try {
    const { user } = await getAuthSession();
    if (!user) {
      return NextResponse.json(
        { error: 'Please sign in to submit a review.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const product_id = String(body?.product_id || '').trim();
    const author_name = String(body?.author_name || '').trim();
    const rating = Number(body?.rating);
    const comment = String(body?.comment || '').trim();

    if (!product_id || author_name.length < 2 || comment.length < 3) {
      return NextResponse.json({ error: 'All review fields are required.' }, { status: 400 });
    }

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return NextResponse.json({ error: 'Rating must be between 1 and 5.' }, { status: 400 });
    }

    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return NextResponse.json({ error: 'Database is not configured.' }, { status: 503 });
    }

    const { data, error } = await supabase
      .from('reviews')
      .insert({
        product_id,
        user_id: user.id,
        author_name,
        rating,
        comment,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: 'Could not save review.' }, { status: 500 });
    }

    return NextResponse.json({ review: data }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid request payload.' }, { status: 400 });
  }
}
