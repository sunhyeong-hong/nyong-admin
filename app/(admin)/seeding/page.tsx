'use client';

import { useState, useEffect, useCallback } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Cat, Upload, Calendar, Trash2, Loader2, Plus, ChevronLeft, ChevronRight, Crop } from 'lucide-react';
import { createBrowserSupabase } from '@/lib/supabase-client';
import { ImageCropper } from '@/components/image-cropper';
import { convertHeicToJpeg } from '@/lib/heic-convert';

interface NyongOption {
  id: number;
  name: string;
  front_photo_url: string;
  upload_count: number;
}

interface ScheduleGroup {
  nyong: { name: string; front_photo_url: string };
  uploads: { id: number; image_url: string; tag: string | null; uploaded_at: string }[];
}

// ─── Tab 1: 뇽 등록 ───

function NyongRegisterSection({
  adminId,
  onRegistered,
}: {
  adminId: string;
  onRegistered: () => void;
}) {
  const [name, setName] = useState('');
  const [birthday, setBirthday] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | 'unknown'>('unknown');
  const [personality, setPersonality] = useState('');
  const [frontPhoto, setFrontPhoto] = useState<File | null>(null);
  const [frontPreview, setFrontPreview] = useState<string | null>(null);
  const [extraPhotos, setExtraPhotos] = useState<File[]>([]);
  const [extraPreviews, setExtraPreviews] = useState<string[]>([]);
  const [isRegistering, setIsRegistering] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [cropTarget, setCropTarget] = useState<'front' | number | null>(null);

  const handleFrontPhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.files?.[0];
    e.target.value = '';
    if (!raw) return;
    const file = await convertHeicToJpeg(raw);
    const url = URL.createObjectURL(file);
    setCropSrc(url);
    setCropTarget('front');
  };

  const handleExtraPhotosChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const rawFiles = Array.from(e.target.files).slice(0, 4 - extraPhotos.length);
    e.target.value = '';
    if (rawFiles.length === 0) return;
    // HEIC 변환 후 순차 크롭
    const converted = await Promise.all(rawFiles.map(convertHeicToJpeg));
    setPendingExtras(converted.slice(1));
    setCropSrc(URL.createObjectURL(converted[0]));
    setCropTarget(extraPhotos.length);
  };

  const [pendingExtras, setPendingExtras] = useState<File[]>([]);

  const handleCropDone = (blob: Blob) => {
    const file = new File([blob], `cropped_${Date.now()}.jpg`, { type: 'image/jpeg' });
    const preview = URL.createObjectURL(blob);

    if (cropTarget === 'front') {
      setFrontPhoto(file);
      setFrontPreview(preview);
      setCropSrc(null);
      setCropTarget(null);
    } else if (typeof cropTarget === 'number') {
      setExtraPhotos((prev) => [...prev, file]);
      setExtraPreviews((prev) => [...prev, preview]);

      // 다음 대기 파일 처리
      if (pendingExtras.length > 0) {
        const next = pendingExtras[0];
        setPendingExtras(pendingExtras.slice(1));
        setCropSrc(URL.createObjectURL(next));
        setCropTarget(cropTarget + 1);
      } else {
        setCropSrc(null);
        setCropTarget(null);
      }
    }
  };

  const handleCropCancel = () => {
    setCropSrc(null);
    setCropTarget(null);
    setPendingExtras([]);
  };

  const removeExtra = (index: number) => {
    setExtraPhotos((prev) => prev.filter((_, i) => i !== index));
    setExtraPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const handleRegister = async () => {
    if (!name.trim() || !frontPhoto) return;

    setIsRegistering(true);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('name', name.trim());
      formData.append('ownerId', adminId);
      formData.append('frontPhoto', frontPhoto);
      if (birthday) formData.append('birthday', birthday);
      formData.append('gender', gender);
      if (personality.trim()) formData.append('personality', personality.trim());
      extraPhotos.forEach((f) => formData.append('extraPhotos', f));

      const res = await fetch('/api/seeding/nyong', { method: 'POST', body: formData });
      const data = await res.json();

      if (res.ok) {
        setResult({ success: true, message: `"${data.data.name}" 등록 완료!` });
        setName('');
        setBirthday('');
        setGender('unknown');
        setPersonality('');
        setFrontPhoto(null);
        setFrontPreview(null);
        setExtraPhotos([]);
        setExtraPreviews([]);
        onRegistered();
      } else {
        setResult({ success: false, message: data.error || '등록 실패' });
      }
    } catch {
      setResult({ success: false, message: '등록 실패' });
    } finally {
      setIsRegistering(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Cat className="w-4 h-4" />
          새 뇽 등록
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <label className="text-sm text-gray-500 mb-1 block">뇽 이름 *</label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="예: 냥이, 복이..."
            maxLength={20}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm text-gray-500 mb-1 block">생일</label>
            <Input
              type="date"
              value={birthday}
              onChange={(e) => setBirthday(e.target.value)}
            />
          </div>
          <div>
            <label className="text-sm text-gray-500 mb-1 block">성별</label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value as 'male' | 'female' | 'unknown')}
              className="w-full border rounded-lg px-3 py-2 text-sm"
            >
              <option value="unknown">모름</option>
              <option value="male">남아</option>
              <option value="female">여아</option>
            </select>
          </div>
        </div>

        <div>
          <label className="text-sm text-gray-500 mb-1 block">성격</label>
          <Input
            value={personality}
            onChange={(e) => setPersonality(e.target.value)}
            placeholder="예: 활발하고 장난꾸러기"
            maxLength={30}
          />
        </div>

        <div>
          <label className="text-sm text-gray-500 mb-1 block">대표 사진 * (1:1 크롭)</label>
          <input
            type="file"
            accept="image/*"
            onChange={handleFrontPhotoChange}
            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-pink-50 file:text-pink-600 hover:file:bg-pink-100"
          />
          {frontPreview && (
            <img
              src={frontPreview}
              alt="preview"
              className="mt-3 w-32 h-32 object-cover rounded-xl border"
            />
          )}
        </div>

        <div>
          <label className="text-sm text-gray-500 mb-1 block">추가 사진 (최대 4장, 1:1 크롭)</label>
          {extraPhotos.length < 4 && (
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleExtraPhotosChange}
              className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-pink-50 file:text-pink-600 hover:file:bg-pink-100"
            />
          )}
          {extraPreviews.length > 0 && (
            <div className="flex gap-2 mt-3">
              {extraPreviews.map((src, i) => (
                <div key={i} className="relative group">
                  <img src={src} alt="" className="w-20 h-20 object-cover rounded-lg border" />
                  <button
                    type="button"
                    onClick={() => removeExtra(i)}
                    className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 text-white rounded-full text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 크롭 모달 */}
        {cropSrc && (
          <ImageCropper
            imageSrc={cropSrc}
            onCropDone={handleCropDone}
            onCancel={handleCropCancel}
          />
        )}

        <Button
          onClick={handleRegister}
          disabled={isRegistering || !name.trim() || !frontPhoto}
          className="w-full"
        >
          {isRegistering ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              등록 중...
            </>
          ) : (
            <>
              <Plus className="w-4 h-4 mr-2" />
              뇽 등록
            </>
          )}
        </Button>

        {result && (
          <div
            className={`p-3 rounded-lg text-sm text-center ${
              result.success ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
            }`}
          >
            {result.message}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Tab 2: 대량 업로드 ───

function BulkUploadSection({
  adminId,
  nyongs,
}: {
  adminId: string;
  nyongs: NyongOption[];
}) {
  const [selectedNyongId, setSelectedNyongId] = useState<number | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  });
  const [isUploading, setIsUploading] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);
  const [filePreviews, setFilePreviews] = useState<string[]>([]);
  const [bulkCropSrc, setBulkCropSrc] = useState<string | null>(null);
  const [bulkCropIndex, setBulkCropIndex] = useState(0);
  const [pendingRawFiles, setPendingRawFiles] = useState<File[]>([]);

  const handleFilesChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const rawFiles = Array.from(e.target.files);
    e.target.value = '';
    // HEIC 변환 (병렬) — 변환 실패한 HEIF 파일은 브라우저에서 렌더링 불가하므로 제외
    const converted = await Promise.all(rawFiles.map(convertHeicToJpeg));
    const usable = converted.filter((f) => f.type !== 'image/heic' && f.type !== 'image/heif');
    if (usable.length === 0) return;
    setPendingRawFiles(usable);
    setFiles([]);
    setFilePreviews([]);
    setTags([]);
    setBulkCropSrc(URL.createObjectURL(usable[0]));
    setBulkCropIndex(0);
  };

  const handleBulkCropDone = (blob: Blob) => {
    const file = new File([blob], `crop_${bulkCropIndex}.jpg`, { type: 'image/jpeg' });
    const preview = URL.createObjectURL(blob);

    const tagFromName = (pendingRawFiles[bulkCropIndex]?.name || '').replace(/\.[^/.]+$/, '').replace(/\s/g, '').slice(0, 30);

    setFiles((prev) => [...prev, file]);
    setFilePreviews((prev) => [...prev, preview]);
    setTags((prev) => [...prev, tagFromName]);

    const nextIndex = bulkCropIndex + 1;
    if (nextIndex < pendingRawFiles.length) {
      setBulkCropSrc(URL.createObjectURL(pendingRawFiles[nextIndex]));
      setBulkCropIndex(nextIndex);
    } else {
      setBulkCropSrc(null);
      setPendingRawFiles([]);
    }
  };

  const handleBulkCropCancel = () => {
    // 현재 파일 스킵하고 다음으로
    const nextIndex = bulkCropIndex + 1;
    if (nextIndex < pendingRawFiles.length) {
      setBulkCropSrc(URL.createObjectURL(pendingRawFiles[nextIndex]));
      setBulkCropIndex(nextIndex);
    } else {
      setBulkCropSrc(null);
      setPendingRawFiles([]);
    }
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
    setFilePreviews((prev) => prev.filter((_, i) => i !== index));
    setTags((prev) => prev.filter((_, i) => i !== index));
  };

  const updateTag = (index: number, value: string) => {
    setTags((prev) => prev.map((t, i) => (i === index ? value : t)));
  };

  const getSchedulePreview = () => {
    if (!files.length || !startDate) return [];
    return files.map((file, i) => {
      const d = new Date(startDate);
      d.setDate(d.getDate() + i);
      return {
        name: file.name,
        date: d.toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' }),
        dateISO: d.toISOString().split('T')[0],
      };
    });
  };

  const [uploadProgress, setUploadProgress] = useState('');

  const handleUpload = async () => {
    if (!selectedNyongId || files.length === 0) return;

    const confirmed = window.confirm(
      `${files.length}장을 ${startDate}부터 업로드하시겠습니까?`
    );
    if (!confirmed) return;

    setIsUploading(true);
    setResult(null);

    const BATCH_SIZE = 3;
    let totalUploaded = 0;
    let currentStartDate = startDate;
    let lastError = '';

    try {
      for (let i = 0; i < files.length; i += BATCH_SIZE) {
        const batch = files.slice(i, i + BATCH_SIZE);
        const batchTags = tags.slice(i, i + BATCH_SIZE);
        setUploadProgress(`${i + 1}~${Math.min(i + batch.length, files.length)} / ${files.length}장 업로드 중...`);

        const formData = new FormData();
        formData.append('nyongId', String(selectedNyongId));
        formData.append('ownerId', adminId);
        formData.append('startDate', currentStartDate);
        batch.forEach((f) => formData.append('files', f));
        formData.append('tags', JSON.stringify(batchTags));

        const res = await fetch('/api/seeding/upload', { method: 'POST', body: formData });
        const data = await res.json();

        if (!res.ok || !data.success) {
          lastError = data.error || '업로드 실패';
          break;
        }

        totalUploaded += data.uploaded;

        // 다음 배치의 시작 날짜를 마지막 배정 날짜 + 1일로 설정
        const lastResult = data.results?.filter((r: any) => r.date).pop();
        if (lastResult?.date) {
          const next = new Date(lastResult.date);
          next.setDate(next.getDate() + 1);
          currentStartDate = next.toISOString().split('T')[0];
        }
      }

      if (lastError) {
        setResult({ success: false, message: `${totalUploaded}장 업로드 후 오류: ${lastError}` });
      } else {
        setResult({
          success: true,
          message: `${totalUploaded}/${files.length}장 업로드 완료!`,
        });
        setFiles([]);
        setFilePreviews([]);
        setTags([]);
      }
    } catch {
      setResult({ success: false, message: totalUploaded > 0 ? `${totalUploaded}장 업로드 후 오류 발생` : '업로드 실패' });
    } finally {
      setIsUploading(false);
      setUploadProgress('');
    }
  };

  const preview = getSchedulePreview();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Upload className="w-4 h-4" />
          대량 업로드
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* 뇽 선택 */}
        <div>
          <label className="text-sm text-gray-500 mb-1 block">뇽 선택</label>
          <select
            value={selectedNyongId ?? ''}
            onChange={(e) => setSelectedNyongId(e.target.value ? parseInt(e.target.value) : null)}
            className="w-full border rounded-lg px-3 py-2 text-sm"
          >
            <option value="">뇽을 선택하세요...</option>
            {nyongs.map((n) => (
              <option key={n.id} value={n.id}>
                {n.name} (업로드 {n.upload_count}장)
              </option>
            ))}
          </select>
        </div>

        {/* 파일 선택 */}
        <div>
          <label className="text-sm text-gray-500 mb-1 block">사진 파일 (1:1 크롭)</label>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={handleFilesChange}
            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-pink-50 file:text-pink-600 hover:file:bg-pink-100"
          />
          {bulkCropSrc && (
            <div className="mt-2">
              <Badge variant="secondary">
                <Crop className="w-3 h-3 mr-1" />
                크롭 중 {bulkCropIndex + 1}/{pendingRawFiles.length}
              </Badge>
            </div>
          )}
          {files.length > 0 && !bulkCropSrc && (
            <div className="mt-3 space-y-2">
              <p className="text-xs text-gray-500">{files.length}장 크롭 완료</p>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                {filePreviews.map((src, i) => (
                  <div key={i} className="relative group">
                    <img src={src} alt="" className="w-full aspect-square object-cover rounded-lg border" />
                    <button
                      type="button"
                      onClick={() => removeFile(i)}
                      className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 text-white rounded-full text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 크롭 모달 */}
        {bulkCropSrc && (
          <ImageCropper
            imageSrc={bulkCropSrc}
            onCropDone={handleBulkCropDone}
            onCancel={handleBulkCropCancel}
          />
        )}

        {/* 시작일 */}
        <div>
          <label className="text-sm text-gray-500 mb-1 block">시작일</label>
          <Input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </div>

        {/* 스케줄 미리보기 + 태그 입력 */}
        {preview.length > 0 && (
          <div className="bg-gray-50 rounded-xl p-4">
            <p className="text-xs text-gray-500 mb-2">
              스케줄 미리보기 ({preview.length}장) — 각 사진별 태그를 입력하세요
            </p>
            <div className="max-h-80 overflow-y-auto space-y-1.5">
              {preview.map((item, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2 text-sm bg-white rounded-lg px-3 py-2"
                >
                  <span className="text-gray-400 w-10 text-right shrink-0">{item.date}</span>
                  {filePreviews[i] && (
                    <img src={filePreviews[i]} alt="" className="w-8 h-8 rounded object-cover shrink-0" />
                  )}
                  <input
                    type="text"
                    value={tags[i] || ''}
                    onChange={(e) => updateTag(i, e.target.value)}
                    placeholder="태그"
                    maxLength={30}
                    className="flex-1 min-w-0 border rounded px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-pink-300"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 업로드 버튼 */}
        <Button
          onClick={handleUpload}
          disabled={isUploading || !selectedNyongId || files.length === 0}
          className="w-full"
        >
          {isUploading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              {uploadProgress || '업로드 중...'}
            </>
          ) : (
            <>
              <Upload className="w-4 h-4 mr-2" />
              업로드 시작 ({files.length}장)
            </>
          )}
        </Button>

        {result && (
          <div
            className={`p-3 rounded-lg text-sm text-center ${
              result.success ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
            }`}
          >
            {result.message}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Tab 3: 스케줄 현황 (달력 + 드래그앤드롭) ───

const DAY_LABELS = ['일', '월', '화', '수', '목', '금', '토'];

// 배달 예정일 = uploaded_at KST 날짜 + 1일
function toDeliveryDateStr(utcStr: string): string {
  const kstMs = new Date(utcStr).getTime() + 9 * 60 * 60 * 1000;
  const deliveryMs = kstMs + 24 * 60 * 60 * 1000;
  return new Date(deliveryMs).toISOString().split('T')[0];
}

interface DragState {
  uploadId: number;
  nyongId: number;
  fromDate: string;
}

function ScheduleSection({ adminId }: { adminId: string }) {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [schedule, setSchedule] = useState<Record<string, ScheduleGroup>>({});
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [moving, setMoving] = useState<number | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [dragging, setDragging] = useState<DragState | null>(null);
  const [dragOverDate, setDragOverDate] = useState<string | null>(null);
  const [moveError, setMoveError] = useState<string | null>(null);

  const fetchSchedule = useCallback(async (y: number, m: number) => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/seeding/schedule?year=${y}&month=${m}&ownerId=${adminId}`);
      const data = await res.json();
      setSchedule(data.data || {});
      setTotal(data.total || 0);
    } catch {
      // silent
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSchedule(year, month);
  }, [year, month, fetchSchedule]);

  const prevMonth = () => {
    if (month === 1) { setYear((y) => y - 1); setMonth(12); }
    else setMonth((m) => m - 1);
    setSelectedDate(null);
  };

  const nextMonth = () => {
    if (month === 12) { setYear((y) => y + 1); setMonth(1); }
    else setMonth((m) => m + 1);
    setSelectedDate(null);
  };

  const handleDelete = async (uploadId: number) => {
    if (!window.confirm('이 예정 업로드를 삭제하시겠습니까?')) return;
    setDeleting(uploadId);
    try {
      const res = await fetch(`/api/seeding/upload/${uploadId}`, { method: 'DELETE' });
      if (res.ok) {
        fetchSchedule(year, month);
        setSelectedDate(null);
      }
    } catch {
      // silent
    } finally {
      setDeleting(null);
    }
  };

  // date(YYYY-MM-DD) → entries (nyongId 포함)
  type DayEntry = { nyong: ScheduleGroup['nyong']; nyongId: number; upload: ScheduleGroup['uploads'][number] };
  const dateMap: Record<string, DayEntry[]> = {};
  for (const [nyongIdStr, group] of Object.entries(schedule)) {
    const nyongId = parseInt(nyongIdStr);
    for (const upload of group.uploads) {
      const d = toDeliveryDateStr(upload.uploaded_at);
      if (!dateMap[d]) dateMap[d] = [];
      dateMap[d].push({ nyong: group.nyong, nyongId, upload });
    }
  }

  const isDragConflict = (targetDate: string): boolean => {
    if (!dragging) return false;
    return (dateMap[targetDate] || []).some(
      (e) => e.nyongId === dragging.nyongId && e.upload.id !== dragging.uploadId
    );
  };

  const handleDrop = async (targetDate: string) => {
    if (!dragging || dragging.fromDate === targetDate) return;
    if (isDragConflict(targetDate)) return;

    setMoving(dragging.uploadId);
    setMoveError(null);
    const uploadId = dragging.uploadId;
    try {
      const res = await fetch(`/api/seeding/upload/${uploadId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newDate: targetDate }),
      });
      if (res.ok) {
        await fetchSchedule(year, month);
        setSelectedDate(targetDate);
      } else {
        const data = await res.json();
        setMoveError(data.error || '날짜 변경 실패');
        setTimeout(() => setMoveError(null), 3000);
      }
    } finally {
      setMoving(null);
    }
  };

  const todayStr = today.toLocaleDateString('sv-SE');
  const daysInMonth = new Date(year, month, 0).getDate();
  const firstDayOfWeek = new Date(year, month - 1, 1).getDay();
  const cells: (number | null)[] = [
    ...Array(firstDayOfWeek).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const selectedEntries = selectedDate ? (dateMap[selectedDate] || []) : [];

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            스케줄 현황
          </CardTitle>
          <div className="flex items-center gap-3">
            <Badge variant="secondary">총 {total}장</Badge>
            <div className="flex items-center gap-1">
              <button onClick={prevMonth} className="p-1 hover:bg-gray-100 rounded transition-colors">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-sm font-medium w-20 text-center">
                {year}년 {month}월
              </span>
              <button onClick={nextMonth} className="p-1 hover:bg-gray-100 rounded transition-colors">
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {moveError && (
          <div className="mb-3 px-3 py-2 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
            {moveError}
          </div>
        )}
        {!isLoading && total > 0 && (
          <p className="text-xs text-gray-400 mb-3">
            뇽 카드를 다른 날짜로 드래그하여 날짜를 변경할 수 있습니다.
          </p>
        )}

        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-7 mb-1">
              {DAY_LABELS.map((label, i) => (
                <div
                  key={label}
                  className={`text-center text-xs font-medium py-1.5 ${
                    i === 0 ? 'text-red-400' : i === 6 ? 'text-blue-400' : 'text-gray-400'
                  }`}
                >
                  {label}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {cells.map((day, i) => {
                if (day === null) return <div key={`e-${i}`} />;

                const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                const entries = dateMap[dateStr] || [];
                const isToday = dateStr === todayStr;
                const isSelected = dateStr === selectedDate;
                const isPast = dateStr < todayStr;
                const dow = i % 7;
                const isDragOver = dragOverDate === dateStr && !!dragging;
                const isConflict = isDragConflict(dateStr);
                const isSameDate = dragging?.fromDate === dateStr;

                let cellClass = 'min-h-[72px] md:min-h-[96px] rounded-lg border p-1.5 md:p-2 transition-all select-none overflow-visible ';
                cellClass += dragging ? 'cursor-copy ' : 'cursor-pointer ';

                if (isDragOver) {
                  cellClass += isConflict
                    ? 'ring-2 ring-red-400 border-red-300 bg-red-50 '
                    : isSameDate
                    ? 'ring-2 ring-gray-300 border-gray-300 '
                    : 'ring-2 ring-green-400 border-green-300 bg-green-50 ';
                } else if (isSelected) {
                  cellClass += 'border-pink-400 bg-pink-50 ring-1 ring-pink-300 ';
                } else if (isToday) {
                  cellClass += 'border-pink-200 bg-pink-50 ';
                } else if (isPast) {
                  cellClass += 'border-gray-100 bg-gray-50 ';
                } else {
                  cellClass += entries.length > 0
                    ? 'border-gray-200 bg-white hover:bg-gray-50 '
                    : 'border-gray-100 bg-white hover:bg-gray-50 ';
                }

                return (
                  <div
                    key={dateStr}
                    onClick={() => { if (!dragging) setSelectedDate(isSelected ? null : dateStr); }}
                    onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; setDragOverDate(dateStr); }}
                    onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragOverDate(null); }}
                    onDrop={(e) => { e.preventDefault(); setDragOverDate(null); handleDrop(dateStr); setDragging(null); }}
                    className={cellClass}
                  >
                    <div
                      className={`text-xs font-medium mb-1 ${
                        isToday ? 'text-pink-600'
                        : dow === 0 ? 'text-red-400'
                        : dow === 6 ? 'text-blue-400'
                        : 'text-gray-600'
                      }`}
                    >
                      {day}
                    </div>
                    <div className="space-y-0.5">
                      {entries.map(({ nyong, nyongId, upload }) => {
                        const isDraggingThis = dragging?.uploadId === upload.id;
                        const isMovingThis = moving === upload.id;
                        return (
                          <div
                            key={upload.id}
                            draggable
                            onDragStart={(e) => {
                              e.stopPropagation();
                              e.dataTransfer.effectAllowed = 'move';
                              setDragging({ uploadId: upload.id, nyongId, fromDate: dateStr });
                              setSelectedDate(null);
                            }}
                            onDragEnd={() => { setDragging(null); setDragOverDate(null); }}
                            className={`relative group/card flex items-center gap-1 bg-white rounded border border-pink-100 px-1.5 py-1 cursor-grab active:cursor-grabbing transition-opacity z-0 hover:z-50 ${
                              isDraggingThis || isMovingThis ? 'opacity-40' : ''
                            }`}
                          >
                            {/* hover tooltip */}
                            {!isDraggingThis && !isMovingThis && (
                              <div className="absolute bottom-full left-0 mb-1.5 hidden group-hover/card:block pointer-events-none z-50">
                                <div className="bg-white border border-gray-200 rounded-xl shadow-xl p-2 w-44">
                                  <img
                                    src={upload.image_url}
                                    alt=""
                                    className="w-full aspect-square object-cover rounded-lg mb-2"
                                  />
                                  <div className="flex items-center gap-1.5">
                                    <img
                                      src={nyong.front_photo_url}
                                      alt=""
                                      className="w-4 h-4 rounded-full object-cover shrink-0"
                                    />
                                    <p className="text-xs text-gray-800 break-words leading-snug">
                                      {nyong.name}{upload.tag ? ` - ${upload.tag}` : ''}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            )}

                            {isMovingThis ? (
                              <Loader2 className="w-3 h-3 animate-spin text-pink-400 shrink-0" />
                            ) : (
                              <img
                                src={nyong.front_photo_url}
                                alt=""
                                className="w-4 h-4 rounded-full object-cover shrink-0 pointer-events-none"
                              />
                            )}
                            <span className="text-xs text-gray-700 truncate leading-tight pointer-events-none">
                              {nyong.name}{upload.tag ? ` - ${upload.tag}` : ''}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {selectedDate && (
              <div className="mt-4 border rounded-xl overflow-hidden">
                <div className="px-4 py-2.5 bg-gray-50 border-b flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700">
                    {new Date(selectedDate + 'T12:00:00').toLocaleDateString('ko-KR', {
                      month: 'long',
                      day: 'numeric',
                      weekday: 'short',
                    })}
                  </span>
                  <span className="text-xs text-gray-400">{selectedEntries.length}건</span>
                </div>
                {selectedEntries.length === 0 ? (
                  <p className="text-sm text-gray-400 text-center py-6">업로드 없음</p>
                ) : (
                  <div className="divide-y">
                    {selectedEntries.map(({ nyong, upload }) => (
                      <div key={upload.id} className="flex items-center gap-3 px-4 py-3">
                        <img
                          src={upload.image_url}
                          alt=""
                          className="w-14 h-14 rounded-lg object-cover shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <span className="text-sm font-medium">
                            {nyong.name}{upload.tag ? ` - ${upload.tag}` : ''}
                          </span>
                        </div>
                        <button
                          onClick={() => handleDelete(upload.id)}
                          disabled={deleting === upload.id}
                          className="p-2 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors shrink-0"
                        >
                          {deleting === upload.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

// ─── 메인 페이지 ───

export default function SeedingPage() {
  const [adminId, setAdminId] = useState<string | null>(null);
  const [nyongs, setNyongs] = useState<NyongOption[]>([]);
  const [activeTab, setActiveTab] = useState('register');

  useEffect(() => {
    const supabase = createBrowserSupabase();
    supabase.auth.getSession().then(({ data }) => {
      setAdminId(data.session?.user?.id || null);
    });
  }, []);

  const fetchAdminNyongs = useCallback(async () => {
    if (!adminId) return;
    try {
      const res = await fetch('/api/nyongs?page=1&search=');
      const data = await res.json();
      setNyongs((data.data || []).filter((n: NyongOption & { owner_id: string }) => n.owner_id === adminId));
    } catch {
      // silent
    }
  }, [adminId]);

  useEffect(() => {
    fetchAdminNyongs();
  }, [fetchAdminNyongs]);

  if (!adminId) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <h1 className="text-xl md:text-2xl font-bold">어드민 업로드</h1>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="register" className="gap-1.5">
            <Cat className="w-4 h-4" />
            뇽 등록
          </TabsTrigger>
          <TabsTrigger value="upload" className="gap-1.5">
            <Upload className="w-4 h-4" />
            대량 업로드
          </TabsTrigger>
          <TabsTrigger value="schedule" className="gap-1.5">
            <Calendar className="w-4 h-4" />
            스케줄
          </TabsTrigger>
        </TabsList>

        <TabsContent value="register">
          <NyongRegisterSection adminId={adminId} onRegistered={fetchAdminNyongs} />
        </TabsContent>

        <TabsContent value="upload">
          <BulkUploadSection adminId={adminId} nyongs={nyongs} />
        </TabsContent>

        <TabsContent value="schedule">
          <ScheduleSection adminId={adminId} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
