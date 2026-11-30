import { DRIVE_BACKUP_FILENAME } from './driveProgress';

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  size?: string;
  webViewLink?: string;
}

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';

function sanitizeDriveQueryTerm(input: string): string {
  return input.replace(/\\/g, '\\\\').replace(/'/g, "\\'").trim();
}

async function parseDriveError(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { error?: { message?: string } };
    if (body?.error?.message) return body.error.message;
  } catch {
    // ignore parse error
  }
  return `Erreur Google Drive (${res.status})`;
}

export async function listDriveFiles(
  accessToken: string,
  options: { onlyAppFiles: boolean; searchQuery?: string; pageSize?: number }
): Promise<DriveFileItem[]> {
  const filters: string[] = ['trashed = false'];
  if (options.onlyAppFiles) {
    filters.push("(name contains 'recif-litteral' or name contains 'Recif-Litteral' or name contains 'Récif-Littéral')");
  }
  const cleanSearch = sanitizeDriveQueryTerm(options.searchQuery ?? '');
  if (cleanSearch.length > 0) {
    filters.push(`name contains '${cleanSearch}'`);
  }

  const params = new URLSearchParams({
    q: filters.join(' and '),
    pageSize: String(options.pageSize ?? 20),
    orderBy: 'modifiedTime desc',
    fields: 'files(id,name,mimeType,modifiedTime,size,webViewLink)',
  });

  const res = await fetch(`${DRIVE_API_BASE}/files?${params.toString()}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    throw new Error(await parseDriveError(res));
  }

  const data = (await res.json()) as { files?: DriveFileItem[] };
  return Array.isArray(data.files) ? data.files : [];
}

export async function findBackupFile(accessToken: string): Promise<DriveFileItem | null> {
  const params = new URLSearchParams({
    q: `name = '${DRIVE_BACKUP_FILENAME}' and trashed = false`,
    pageSize: '1',
    orderBy: 'modifiedTime desc',
    fields: 'files(id,name,mimeType,modifiedTime,size,webViewLink)',
  });
  const res = await fetch(`${DRIVE_API_BASE}/files?${params.toString()}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    throw new Error(await parseDriveError(res));
  }
  const data = (await res.json()) as { files?: DriveFileItem[] };
  return data.files?.[0] ?? null;
}

export async function createDriveFile(
  accessToken: string,
  name: string,
  mimeType: string,
  content: string
): Promise<DriveFileItem> {
  const boundary = 'recif_litteral_multipart_boundary';
  const metadata = JSON.stringify({ name, mimeType });
  const body =
    `--${boundary}\r\n` +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    `${metadata}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: ${mimeType}; charset=UTF-8\r\n\r\n` +
    `${content}\r\n` +
    `--${boundary}--`;

  const res = await fetch(
    `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id,name,mimeType,modifiedTime,size,webViewLink`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body,
    }
  );
  if (!res.ok) {
    throw new Error(await parseDriveError(res));
  }
  return (await res.json()) as DriveFileItem;
}

export async function updateDriveFile(
  accessToken: string,
  fileId: string,
  mimeType: string,
  content: string
): Promise<DriveFileItem> {
  const res = await fetch(
    `${DRIVE_UPLOAD_BASE}/files/${encodeURIComponent(fileId)}?uploadType=media&fields=id,name,mimeType,modifiedTime,size,webViewLink`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `${mimeType}; charset=UTF-8`,
      },
      body: content,
    }
  );
  if (!res.ok) {
    throw new Error(await parseDriveError(res));
  }
  return (await res.json()) as DriveFileItem;
}

export async function downloadDriveFileText(
  accessToken: string,
  fileId: string
): Promise<string> {
  const res = await fetch(
    `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}?alt=media`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) {
    throw new Error(await parseDriveError(res));
  }
  return await res.text();
}

export async function deleteDriveFile(accessToken: string, fileId: string): Promise<void> {
  const res = await fetch(`${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    throw new Error(await parseDriveError(res));
  }
}
