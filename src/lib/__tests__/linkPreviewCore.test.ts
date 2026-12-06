import { describe, expect, it } from 'vitest';
import {
  extractOpenGraphFromHtml,
  extractYouTubeChannelIdFromHtml,
  extractYouTubeVideoIdsFromXml,
  isSafePublicHttpUrl,
  pickRandomOtherImage,
} from '../linkPreviewCore';

describe('linkPreviewCore', () => {
  it('extrahiert OpenGraph-Bild, Titel, Handle und mehrere Bild-Kandidaten aus HTML', () => {
    const html = `
      <html>
        <head>
          <meta property="og:title" content="Max Mustermann (@maxfit) • Instagram-Fotos und -Videos" />
          <meta property="og:image" content="https://cdn.example.com/pic1.jpg?a=1&amp;b=2" />
        </head>
        <body>
          <img src="https://cdn.example.com/pic2.webp" />
          <img src="https://cdn.example.com/favicon.ico" />
        </body>
      </html>
    `;
    const meta = extractOpenGraphFromHtml(html, 'https://www.instagram.com/maxfit/');
    expect(meta.title).toBe('Max Mustermann');
    expect(meta.creatorName).toBe('@maxfit');
    expect(meta.imageUrl).toBe('https://cdn.example.com/pic1.jpg?a=1&b=2');
    expect(meta.imageCandidates).toEqual([
      'https://cdn.example.com/pic1.jpg?a=1&b=2',
      'https://cdn.example.com/pic2.webp',
    ]);
    expect(meta.blockedByLoginWall).toBe(false);
  });

  it('extrahiert YouTube-Channel-IDs und Video-IDs aus RSS-XML', () => {
    const html = `{"channelId":"UC1234567890123456789012"}`;
    expect(extractYouTubeChannelIdFromHtml(html)).toBe('UC1234567890123456789012');

    const xml = `<feed><entry><yt:videoId>dQw4w9WgXcQ</yt:videoId></entry><entry><yt:videoId>abc123XYZ00</yt:videoId></entry></feed>`;
    expect(extractYouTubeVideoIdsFromXml(xml)).toEqual(['dQw4w9WgXcQ', 'abc123XYZ00']);
  });

  it('wählt zuverlässig ein anderes zufälliges Bild aus der Liste', () => {
    const candidates = ['https://a.test/1.jpg', 'https://a.test/2.jpg', 'https://a.test/3.jpg'];
    const picked = pickRandomOtherImage(candidates, ['https://a.test/1.jpg'], () => 0);
    expect(picked).toBe('https://a.test/2.jpg');
  });

  it('blockiert lokale Adressen gegen SSRF und lässt öffentliche HTTPS-URLs zu', () => {
    expect(isSafePublicHttpUrl('https://www.youtube.com/@test')).toBe(true);
    expect(isSafePublicHttpUrl('http://localhost:5173/test')).toBe(false);
    expect(isSafePublicHttpUrl('http://192.168.1.1/admin')).toBe(false);
  });
});
