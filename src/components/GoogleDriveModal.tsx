import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  Cloud,
  CloudDownload,
  CloudUpload,
  ExternalLink,
  FileText,
  FolderOpen,
  LogOut,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { RunSnapshot } from '../game/types';
import {
  DRIVE_BACKUP_FILENAME,
  applyCloudProgressLocally,
  buildLocalProgressPayload,
  formatPedagogicalReportText,
  parseCloudProgressPayload,
  type ReefCloudProgressPayload,
} from '../services/driveProgress';
import {
  getAccessToken,
  getCurrentUser,
  googleSignIn,
  initAuth,
  logout,
} from '../services/googleAuth';
import {
  createDriveFile,
  deleteDriveFile,
  downloadDriveFileText,
  findBackupFile,
  listDriveFiles,
  updateDriveFile,
  type DriveFileItem,
} from '../services/googleDrive';

interface GoogleDriveModalProps {
  lastRun: RunSnapshot | null;
  onProgressRestored: () => void;
  onClose: () => void;
}

type PendingConfirmation =
  | {
      kind: 'overwrite_backup';
      existingFile: DriveFileItem;
      payload: ReefCloudProgressPayload;
    }
  | {
      kind: 'delete_file';
      file: DriveFileItem;
    }
  | {
      kind: 'restore_backup';
      file: DriveFileItem;
      payload: ReefCloudProgressPayload;
    };

function formatFileDate(iso?: string): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

function formatFileSize(sizeStr?: string): string {
  const bytes = Number(sizeStr);
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1).replace('.', ',')} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} Mo`;
}

export function GoogleDriveModal({
  lastRun,
  onProgressRestored,
  onClose,
}: GoogleDriveModalProps) {
  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<User | null>(() => getCurrentUser());
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [files, setFiles] = useState<DriveFileItem[]>([]);
  const [onlyAppFiles, setOnlyAppFiles] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirmation | null>(null);

  const fetchFiles = useCallback(
    async (filterAppOnly: boolean, query: string) => {
      const token = await getAccessToken();
      if (!token) {
        setNeedsAuth(true);
        return;
      }
      setIsLoadingFiles(true);
      try {
        const list = await listDriveFiles(token, {
          onlyAppFiles: filterAppOnly,
          searchQuery: query,
          pageSize: 25,
        });
        setFiles(list);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur de lecture Google Drive.';
        setStatusMessage({ kind: 'error', text: message });
      } finally {
        setIsLoadingFiles(false);
      }
    },
    []
  );

  useEffect(() => {
    const unsubscribe = initAuth(
      (authUser) => {
        setUser(authUser);
        setNeedsAuth(false);
      },
      () => {
        setNeedsAuth(true);
      }
    );
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!needsAuth) {
      void fetchFiles(onlyAppFiles, searchQuery);
    }
  }, [needsAuth, onlyAppFiles, fetchFiles]);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setStatusMessage(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setUser(result.user);
        setNeedsAuth(false);
        setStatusMessage({
          kind: 'success',
          text: `Connecté en tant que ${result.user.displayName ?? result.user.email ?? 'explorateur Google'}.`,
        });
      }
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Connexion Google annulée ou bloquée par le navigateur.';
      setStatusMessage({ kind: 'error', text: message });
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setFiles([]);
    setNeedsAuth(true);
    setPendingConfirm(null);
    setStatusMessage({ kind: 'success', text: 'Déconnecté de Google Drive.' });
  };

  const handleSaveProgressClick = async () => {
    const token = await getAccessToken();
    if (!token) {
      setNeedsAuth(true);
      return;
    }
    setBusyAction('save');
    setStatusMessage(null);
    try {
      const payload = buildLocalProgressPayload();
      const existing = await findBackupFile(token);
      if (existing) {
        // Mandatory explicit confirmation before overwriting an existing Drive file
        setPendingConfirm({
          kind: 'overwrite_backup',
          existingFile: existing,
          payload,
        });
      } else {
        await createDriveFile(
          token,
          DRIVE_BACKUP_FILENAME,
          'application/json',
          JSON.stringify(payload, null, 2)
        );
        setStatusMessage({
          kind: 'success',
          text: `Sauvegarde créée sur Google Drive : ${DRIVE_BACKUP_FILENAME}`,
        });
        await fetchFiles(onlyAppFiles, searchQuery);
      }
    } catch (err) {
      setStatusMessage({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Échec de la sauvegarde sur Google Drive.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleExportReport = async () => {
    const token = await getAccessToken();
    if (!token) {
      setNeedsAuth(true);
      return;
    }
    setBusyAction('report');
    setStatusMessage(null);
    try {
      const payload = buildLocalProgressPayload();
      const text = formatPedagogicalReportText(payload, lastRun);
      const stamp = new Date().toISOString().slice(0, 10);
      const filename = `Recif-Litteral-Bilan-${stamp}.txt`;
      await createDriveFile(token, filename, 'text/plain', text);
      setStatusMessage({
        kind: 'success',
        text: `Bilan pédagogique exporté dans Google Drive : ${filename}`,
      });
      await fetchFiles(onlyAppFiles, searchQuery);
    } catch (err) {
      setStatusMessage({
        kind: 'error',
        text: err instanceof Error ? err.message : "Échec de l'export du bilan.",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handlePrepareRestore = async (file: DriveFileItem) => {
    const token = await getAccessToken();
    if (!token) {
      setNeedsAuth(true);
      return;
    }
    setBusyAction(`restore-${file.id}`);
    setStatusMessage(null);
    try {
      const text = await downloadDriveFileText(token, file.id);
      const parsed = parseCloudProgressPayload(text);
      if (!parsed) {
        setStatusMessage({
          kind: 'error',
          text: `Le fichier « ${file.name} » n’est pas une sauvegarde Récif Littéral valide.`,
        });
        return;
      }
      setPendingConfirm({
        kind: 'restore_backup',
        file,
        payload: parsed,
      });
    } catch (err) {
      setStatusMessage({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Impossible de lire ce fichier Google Drive.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleExecuteConfirmation = async () => {
    if (!pendingConfirm) return;
    const action = pendingConfirm;
    setPendingConfirm(null);

    if (action.kind === 'restore_backup') {
      applyCloudProgressLocally(action.payload);
      onProgressRestored();
      setStatusMessage({
        kind: 'success',
        text: `Progression restaurée depuis « ${action.file.name} » (Record : ${action.payload.bestScore} pts, ${action.payload.unlockedBadgeIds.length} badges, ${action.payload.unlockedBossRewardIds.length} trophées Boss).`,
      });
      return;
    }

    const token = await getAccessToken();
    if (!token) {
      setNeedsAuth(true);
      return;
    }

    setBusyAction(action.kind);
    setStatusMessage(null);
    try {
      if (action.kind === 'overwrite_backup') {
        await updateDriveFile(
          token,
          action.existingFile.id,
          'application/json',
          JSON.stringify(action.payload, null, 2)
        );
        setStatusMessage({
          kind: 'success',
          text: `Sauvegarde mise à jour sur Google Drive : ${action.existingFile.name}`,
        });
      } else if (action.kind === 'delete_file') {
        await deleteDriveFile(token, action.file.id);
        setStatusMessage({
          kind: 'success',
          text: `Fichier supprimé de Google Drive : ${action.file.name}`,
        });
      }
      await fetchFiles(onlyAppFiles, searchQuery);
    } catch (err) {
      setStatusMessage({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Erreur lors de la mise à jour Google Drive.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-6 bg-[#021524]/84"
      role="dialog"
      aria-modal="true"
      aria-labelledby="google-drive-modal-title"
    >
      <div
        data-testid="google-drive-modal"
        className="relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-[#041E32] border border-[#38BDF8]/45 shadow-[0_24px_64px_rgba(0,0,0,0.68)] overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 sm:px-6 py-4 border-b border-[#38BDF8]/25 bg-[#052740]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#0A3B5C] border border-[#38BDF8]/45 flex items-center justify-center shrink-0">
              <Cloud className="w-5 h-5 text-[#38BDF8]" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="google-drive-modal-title"
                className="font-display font-bold text-xl text-[#FFFBEB] truncate"
              >
                Google Drive · Sauvegarde &amp; Bilans
              </h2>
              <p className="text-xs text-[#BAE6FD] truncate">
                Synchronise tes scores, badges, trophées de Boss et exports pédagogiques
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Fermer Google Drive"
            onClick={onClose}
            className="w-10 h-10 rounded-xl bg-[#083452] hover:bg-[#0E4A70] text-[#E0F2FE] flex items-center justify-center cursor-pointer transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-4">
          {statusMessage && (
            <div
              role="status"
              data-testid="drive-status-banner"
              className={`rounded-xl px-4 py-2.5 border text-xs sm:text-sm ${
                statusMessage.kind === 'success'
                  ? 'bg-[#042F2E] border-[#10B981]/60 text-[#D1FAE5]'
                  : 'bg-[#3B0D19] border-[#FB7185]/70 text-[#FFE4E6]'
              }`}
            >
              {statusMessage.text}
            </div>
          )}

          {needsAuth ? (
            <div className="rounded-2xl bg-[#06273E] border border-[#38BDF8]/30 p-6 text-center space-y-5">
              <div className="mx-auto w-14 h-14 rounded-2xl bg-[#0A3E60] border border-[#38BDF8]/40 flex items-center justify-center">
                <FolderOpen className="w-7 h-7 text-[#38BDF8]" aria-hidden="true" />
              </div>

              <div className="space-y-1.5 max-w-md mx-auto">
                <h3 className="font-display font-bold text-lg text-[#FFFBEB]">
                  Connecte ton compte Google Drive
                </h3>
                <p className="text-xs sm:text-sm text-[#BAE6FD] leading-relaxed">
                  Avec ton autorisation, Récif Littéral peut sauvegarder et restaurer ta progression
                  (scores, badges sous-marins, récompenses de Boss, réglages de police) et exporter
                  tes bilans pédagogiques directement sur ton Drive.
                </p>
              </div>

              {/* Official Google Sign-In Material Button */}
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  data-testid="google-signin-btn"
                  disabled={isLoggingIn}
                  onClick={handleLogin}
                  className="inline-flex items-center gap-3 px-5 py-2.5 rounded-full bg-white hover:bg-[#F8FAFC] active:bg-[#F1F5F9] text-[#1F1F1F] border border-[#747775] font-medium text-sm shadow-sm transition-colors cursor-pointer disabled:opacity-60"
                >
                  <svg
                    version="1.1"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 48 48"
                    className="w-5 h-5 shrink-0"
                    aria-hidden="true"
                  >
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                    <path fill="none" d="M0 0h48v48H0z" />
                  </svg>
                  <span>
                    {isLoggingIn ? 'Connexion en cours…' : 'Se connecter avec Google'}
                  </span>
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Connected User Strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#06273E] border border-[#38BDF8]/25 px-4 py-3">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#FFFBEB] truncate">
                    {user?.displayName ?? 'Compte Google connecté'}
                  </div>
                  <div className="text-xs text-[#7DD3FC] truncate">{user?.email ?? ''}</div>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#093552] hover:bg-[#0E4A70] text-xs font-semibold text-[#BAE6FD] hover:text-white cursor-pointer transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  Déconnexion
                </button>
              </div>

              {/* Quick Cloud Actions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  data-testid="drive-save-progress-btn"
                  disabled={busyAction !== null}
                  onClick={handleSaveProgressClick}
                  className="flex items-center gap-3 p-3.5 rounded-xl bg-[#073754] hover:bg-[#0B4D75] border border-[#38BDF8]/50 text-left transition-colors cursor-pointer disabled:opacity-60"
                >
                  <div className="w-10 h-10 rounded-lg bg-[#F59E0B]/20 text-[#F59E0B] flex items-center justify-center shrink-0">
                    <CloudUpload className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display font-bold text-sm text-[#FFFBEB]">
                      {busyAction === 'save' ? 'Sauvegarde…' : 'Sauvegarder ma progression'}
                    </div>
                    <div className="text-xs text-[#BAE6FD] truncate">
                      {DRIVE_BACKUP_FILENAME}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  data-testid="drive-export-report-btn"
                  disabled={busyAction !== null}
                  onClick={handleExportReport}
                  className="flex items-center gap-3 p-3.5 rounded-xl bg-[#05363E] hover:bg-[#084C54] border border-[#34D399]/50 text-left transition-colors cursor-pointer disabled:opacity-60"
                >
                  <div className="w-10 h-10 rounded-lg bg-[#34D399]/20 text-[#34D399] flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display font-bold text-sm text-[#FFFBEB]">
                      {busyAction === 'report' ? 'Export en cours…' : 'Exporter un bilan (.txt)'}
                    </div>
                    <div className="text-xs text-[#A7F3D0] truncate">
                      Scores, badges, Boss &amp; erreurs à revoir
                    </div>
                  </div>
                </button>
              </div>

              {/* Drive File Explorer */}
              <div className="rounded-xl bg-[#052338] border border-[#38BDF8]/25 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div
                    role="tablist"
                    aria-label="Filtrer les fichiers Google Drive"
                    className="inline-flex p-1 rounded-lg bg-[#031626] border border-[#38BDF8]/20"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={onlyAppFiles}
                      onClick={() => setOnlyAppFiles(true)}
                      className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                        onlyAppFiles
                          ? 'bg-[#F59E0B] text-[#041C2E]'
                          : 'text-[#BAE6FD] hover:text-white'
                      }`}
                    >
                      Récif Littéral
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={!onlyAppFiles}
                      onClick={() => setOnlyAppFiles(false)}
                      className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                        !onlyAppFiles
                          ? 'bg-[#38BDF8] text-[#041C2E]'
                          : 'text-[#BAE6FD] hover:text-white'
                      }`}
                    >
                      Tout mon Drive
                    </button>
                  </div>

                  <form
                    className="flex items-center gap-1.5 flex-1 min-w-[200px] max-w-xs"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void fetchFiles(onlyAppFiles, searchQuery);
                    }}
                  >
                    <label htmlFor="drive-search-input" className="sr-only">
                      Rechercher un fichier sur Google Drive
                    </label>
                    <div className="relative flex-1">
                      <Search
                        className="w-3.5 h-3.5 text-[#7DD3FC] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="drive-search-input"
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Rechercher un fichier…"
                        className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-[#031626] border border-[#38BDF8]/30 text-xs text-[#FFFBEB] placeholder:text-[#7DD3FC]/60 focus:outline-none focus:border-[#F59E0B]"
                      />
                    </div>
                    <button
                      type="submit"
                      aria-label="Actualiser les fichiers Google Drive"
                      className="w-8 h-8 rounded-lg bg-[#083452] hover:bg-[#0E4A70] text-[#BAE6FD] flex items-center justify-center cursor-pointer transition-colors shrink-0"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${isLoadingFiles ? 'animate-spin' : ''}`}
                      />
                    </button>
                  </form>
                </div>

                {isLoadingFiles ? (
                  <p className="text-xs text-[#BAE6FD] py-6 text-center">
                    Chargement de tes fichiers Google Drive…
                  </p>
                ) : files.length === 0 ? (
                  <p className="text-xs text-[#7DD3FC] py-6 text-center">
                    {onlyAppFiles
                      ? 'Aucune sauvegarde Récif Littéral trouvée sur Drive. Clique sur « Sauvegarder ma progression » pour en créer une.'
                      : 'Aucun fichier trouvé pour cette recherche.'}
                  </p>
                ) : (
                  <ul className="divide-y divide-[#38BDF8]/15 max-h-60 overflow-y-auto">
                    {files.map((file) => {
                      const isJsonBackup =
                        file.name.endsWith('.json') || file.mimeType === 'application/json';
                      return (
                        <li
                          key={file.id}
                          className="py-2.5 flex flex-wrap items-center justify-between gap-2"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="text-xs sm:text-sm font-semibold text-[#FFFBEB] truncate">
                              {file.name}
                            </div>
                            <div className="text-[11px] text-[#7DD3FC]">
                              Modifié : {formatFileDate(file.modifiedTime)}
                              {formatFileSize(file.size) ? ` · ${formatFileSize(file.size)}` : ''}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {isJsonBackup && (
                              <button
                                type="button"
                                disabled={busyAction !== null}
                                onClick={() => handlePrepareRestore(file)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#064E3B] hover:bg-[#047857] text-[#ECFDF5] text-xs font-semibold cursor-pointer transition-colors"
                              >
                                <CloudDownload className="w-3.5 h-3.5" aria-hidden="true" />
                                Restaurer
                              </button>
                            )}
                            {file.webViewLink && (
                              <a
                                href={file.webViewLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Ouvrir ${file.name} dans Google Drive`}
                                className="w-8 h-8 rounded-lg bg-[#083452] hover:bg-[#0E4A70] text-[#BAE6FD] flex items-center justify-center transition-colors"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}
                            <button
                              type="button"
                              aria-label={`Supprimer ${file.name} de Google Drive`}
                              disabled={busyAction !== null}
                              onClick={() => setPendingConfirm({ kind: 'delete_file', file })}
                              className="w-8 h-8 rounded-lg bg-[#3B0D19] hover:bg-[#5E1428] text-[#FDA4AF] flex items-center justify-center cursor-pointer transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-[#38BDF8]/25 bg-[#052740] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#083452] hover:bg-[#0E4A70] text-sm font-semibold text-[#E0F2FE] cursor-pointer transition-colors"
          >
            Fermer
          </button>
        </div>

        {/* Mandatory Explicit Confirmation Overlay for Mutating / Destructive Operations */}
        {pendingConfirm && (
          <div
            className="absolute inset-0 z-10 flex items-center justify-center p-4 bg-[#02111D]/88"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="drive-confirm-title"
          >
            <div className="w-full max-w-md rounded-2xl bg-[#052338] border border-[#F59E0B]/65 p-5 shadow-2xl space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#F59E0B]/20 text-[#F59E0B] flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h3
                    id="drive-confirm-title"
                    className="font-display font-bold text-base text-[#FFFBEB]"
                  >
                    {pendingConfirm.kind === 'delete_file'
                      ? 'Supprimer ce fichier de Google Drive ?'
                      : pendingConfirm.kind === 'overwrite_backup'
                        ? 'Remplacer la sauvegarde existante ?'
                        : 'Restaurer cette sauvegarde ?'}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#BAE6FD] mt-1 leading-relaxed">
                    {pendingConfirm.kind === 'delete_file'
                      ? `Le fichier « ${pendingConfirm.file.name} » sera supprimé définitivement de ton Google Drive. Cette action est irréversible.`
                      : pendingConfirm.kind === 'overwrite_backup'
                        ? `Le fichier « ${pendingConfirm.existingFile.name} » existe déjà sur ton Google Drive. Veux-tu le mettre à jour avec ta progression actuelle ?`
                        : `Ta progression locale sera remplacée par la sauvegarde « ${pendingConfirm.file.name} » (Record : ${pendingConfirm.payload.bestScore} pts, ${pendingConfirm.payload.unlockedBadgeIds.length} badges, ${pendingConfirm.payload.unlockedBossRewardIds.length} trophées Boss).`}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPendingConfirm(null)}
                  className="px-4 py-2 rounded-xl bg-[#083452] hover:bg-[#0E4A70] text-xs sm:text-sm font-semibold text-[#E0F2FE] cursor-pointer transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  data-testid="drive-confirm-proceed-btn"
                  onClick={handleExecuteConfirmation}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
                    pendingConfirm.kind === 'delete_file'
                      ? 'bg-[#E11D48] hover:bg-[#F43F5E] text-white'
                      : 'bg-[#F59E0B] hover:bg-[#FBBF24] text-[#041C2E]'
                  }`}
                >
                  {pendingConfirm.kind === 'delete_file'
                    ? 'Supprimer définitivement'
                    : pendingConfirm.kind === 'overwrite_backup'
                      ? 'Confirmer la mise à jour'
                      : 'Confirmer la restauration'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
