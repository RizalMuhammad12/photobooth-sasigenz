const ROOT_FOLDER_NAME = 'Photo Booth';
// Tempel link folder Google Drive (atau Folder ID) dari pemilik acara di sini.
// Pemilik cukup membagikan folder tersebut ke email Google kamu sebagai Editor.
// Jika dibiarkan kosong (''), foto disimpan ke folder "Photo Booth" di Drive milik akun penyebar script.
const TARGET_FOLDER = 'https://drive.google.com/drive/folders/1MTs9E5su-5tprnWFmG8224W0MAlVhrlR?usp=sharing';
const SECRET_TOKEN = 'tes';

function doGet() {
  return jsonResponse({ ok: true, message: 'Photo Booth Web App aktif.' });
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ ok: false, error: 'Payload kosong.' });
    }

    const payload = JSON.parse(e.postData.contents);
    if (!SECRET_TOKEN || typeof payload.token !== 'string' || payload.token !== SECRET_TOKEN) {
      return jsonResponse({ ok: false, error: 'Token rahasia tidak valid.' });
    }

    const files = Array.isArray(payload.files) ? payload.files : [];
    if (files.length === 0) {
      return jsonResponse({ ok: false, error: 'Tidak ada file foto untuk disimpan.' });
    }

    const rootFolder = getTargetRootFolder();
    const sessionName = resolveSessionName(payload.guestName, payload.session);
    const sessionFolder = rootFolder.createFolder(sessionName);

    // Atur agar siapa pun yang punya link dapat melihat folder sesi (hanya lihat)
    sessionFolder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

    for (let i = 0; i < files.length; i++) {
      const item = files[i] || {};
      const fileName = sanitizeFileName(item.name, i);
      const bytes = decodeJpegDataUrl(item.data);
      const blob = Utilities.newBlob(bytes, 'image/jpeg', fileName);
      sessionFolder.createFile(blob);
    }

    return jsonResponse({
      ok: true,
      url: sessionFolder.getUrl(),
      session: sessionName
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: err && err.message ? err.message : 'Gagal memproses unggahan ke Google Drive.'
    });
  }
}

function extractDriveFolderId(input) {
  const value = typeof input === 'string' ? input.trim() : '';
  if (!value) return '';
  const folderMatch = value.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  if (folderMatch) return folderMatch[1];
  const idParamMatch = value.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idParamMatch) return idParamMatch[1];
  if (/^[a-zA-Z0-9_-]{10,}$/.test(value)) return value;
  throw new Error('Link atau ID folder Google Drive pada TARGET_FOLDER tidak valid.');
}

function getTargetRootFolder() {
  const folderId = extractDriveFolderId(TARGET_FOLDER);
  if (folderId) {
    try {
      return DriveApp.getFolderById(folderId);
    } catch (_) {
      throw new Error('Folder Drive tujuan tidak dapat diakses. Pastikan pemilik sudah membagikan folder ke akun penyebar script sebagai Editor.');
    }
  }
  const existing = DriveApp.getFoldersByName(ROOT_FOLDER_NAME);
  return existing.hasNext() ? existing.next() : DriveApp.createFolder(ROOT_FOLDER_NAME);
}

function sanitizeFolderName(rawName) {
  if (typeof rawName !== 'string') return '';
  return rawName
    .replace(/[\u0000-\u001F\u007F/\\:*?"<>|]/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[.\s]+|[.\s]+$/g, '')
    .slice(0, 50);
}

function resolveSessionName(rawGuestName, rawSession) {
  const cleanGuest = sanitizeFolderName(rawGuestName);
  if (cleanGuest) {
    return cleanGuest;
  }
  if (typeof rawSession === 'string' && /^booth-\d{4}-\d{2}-\d{2}-\d{2}-\d{2}-\d{2}$/.test(rawSession)) {
    return rawSession;
  }
  const tz = Session.getScriptTimeZone() || 'Asia/Jakarta';
  return 'booth-' + Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd-HH-mm-ss');
}

function sanitizeFileName(rawName, index) {
  if (typeof rawName === 'string') {
    const clean = rawName.trim();
    if (clean === 'strip.jpg' || /^foto-\d+\.jpg$/.test(clean)) {
      return clean;
    }
  }
  return index === 0 ? 'strip.jpg' : 'foto-' + index + '.jpg';
}

function decodeJpegDataUrl(dataUrl) {
  if (typeof dataUrl !== 'string') {
    throw new Error('Format data foto tidak valid.');
  }
  const commaIdx = dataUrl.indexOf(',');
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  if (!base64) {
    throw new Error('Data foto kosong.');
  }
  return Utilities.base64Decode(base64);
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
