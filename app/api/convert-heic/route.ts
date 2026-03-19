import { NextRequest, NextResponse } from 'next/server';
import { execFile } from 'child_process';
import { writeFile, readFile, unlink } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';

export async function POST(request: NextRequest) {
  const id = Date.now() + '_' + Math.random().toString(36).slice(2);
  const inputPath = join(tmpdir(), `heic_${id}.heic`);
  const outputPath = join(tmpdir(), `heic_${id}.jpg`);

  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(inputPath, buffer);

    await new Promise<void>((resolve, reject) => {
      execFile('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '92', inputPath, '--out', outputPath], (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    const jpegBuffer = await readFile(outputPath);

    return new NextResponse(jpegBuffer, {
      headers: { 'Content-Type': 'image/jpeg' },
    });
  } catch (error) {
    console.error('[convert-heic] Failed:', error);
    return NextResponse.json({ error: 'Conversion failed' }, { status: 500 });
  } finally {
    unlink(inputPath).catch(() => {});
    unlink(outputPath).catch(() => {});
  }
}
