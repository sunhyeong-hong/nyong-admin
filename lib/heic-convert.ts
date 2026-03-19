/**
 * HEIC/HEIF 파일을 JPEG로 변환합니다.
 * 1차: heic2any (클라이언트), 2차: sharp API (서버 폴백)
 * HEIC가 아닌 파일은 그대로 반환합니다.
 */
export async function convertHeicToJpeg(file: File): Promise<File> {
  const isHeic =
    file.type === 'image/heic' ||
    file.type === 'image/heif' ||
    file.name.toLowerCase().endsWith('.heic') ||
    file.name.toLowerCase().endsWith('.heif');

  if (!isHeic) return file;

  const newName = file.name.replace(/\.(heic|heif)$/i, '.jpg');

  // 1차: 클라이언트 변환
  try {
    const heic2any = (await import('heic2any')).default;
    const converted = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.92 });
    const blob = Array.isArray(converted) ? converted[0] : converted;
    return new File([blob], newName, { type: 'image/jpeg' });
  } catch {
    console.warn(`[heic-convert] 클라이언트 변환 실패, 서버 폴백: ${file.name}`);
  }

  // 2차: 서버 폴백
  try {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch('/api/convert-heic', { method: 'POST', body: formData });
    if (!res.ok) throw new Error('Server conversion failed');
    const blob = await res.blob();
    return new File([blob], newName, { type: 'image/jpeg' });
  } catch {
    console.warn(`[heic-convert] 서버 변환도 실패, 제외: ${file.name}`);
    return file;
  }
}
