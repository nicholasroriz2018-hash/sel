import { NextResponse } from 'next/server';

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const targetUrl = searchParams.get('url');

    if (!targetUrl) {
        return new NextResponse('Missing URL', { status: 400 });
    }

    try {
        let referer = 'https://yupoo.com/';

        // Dynamic Referer Logic: Extract username from photo.yupoo.com URLs
        // Format: https://photo.yupoo.com/USERNAME/ALBUMID/PHOTOID.jpg
        const match = targetUrl.match(/https?:\/\/photo\.yupoo\.com\/([^/]+)\//);
        if (match && match[1]) {
            referer = `https://${match[1]}.yupoo.com/`;
        }

        const response = await fetch(targetUrl, {
            headers: {
                // Mimic a real browser visit to the album page
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
                'Referer': referer,
                'Accept': 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
            },
        });

        if (!response.ok) {
            console.error(`Proxy upstream error for ${targetUrl}: ${response.status} ${response.statusText}`);
            return new NextResponse('Failed to fetch image', { status: response.status });
        }

        const contentType = response.headers.get('content-type') || 'image/jpeg';
        const buffer = await response.arrayBuffer();

        return new NextResponse(buffer, {
            headers: {
                'Content-Type': contentType,
                'Cache-Control': 'public, max-age=31536000, immutable',
            },
        });
    } catch (error) {
        console.error('Proxy internal error:', error);
        return new NextResponse('Internal Server Error', { status: 500 });
    }
}
