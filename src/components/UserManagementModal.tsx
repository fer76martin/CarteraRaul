import React, { useState } from 'react';
import {
  X,
  Users,
  UserPlus,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  Copy,
  Check,
  Shield,
  Crown,
  KeyRound,
  RefreshCw,
  Search,
  AlertCircle,
  CheckCircle2,
  Ban,
} from 'lucide-react';
import { AppUser, UserRole } from '../types/user';
import {
  MASTER_USER_ID,
  saveAppUserToFirestore,
  deleteAppUserFromFirestore,
} from '../services/userService';

interface UserManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  users: AppUser[];
  loggedInUser: AppUser;
  onShowToast: (message: string, type?: 'success' | 'error') => void;
}

export const UserManagementModal: React.FC<UserManagementModalProps> = ({
  isOpen,
  onClose,
  users,
  loggedInUser,
  onShowToast,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showAllPasswords, setShowAllPasswords] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Add / Edit form state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showFormPassword, setShowFormPassword] = useState(true);
  const [role, setRole] = useState<UserRole>('advisor');
  const [active, setActive] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  if (!isOpen || loggedInUser.role !== 'master') return null;

  const generateRandomPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
    const symbols = '#$*@';
    let pwd = '';
    for (let i = 0; i < 6; i++) {
      pwd += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    pwd += symbols.charAt(Math.floor(Math.random() * symbols.length));
    pwd += Math.floor(10 + Math.random() * 89);
    setPassword(pwd);
    setShowFormPassword(true);
  };

  const handleOpenCreate = () => {
    setEditingUserId(null);
    setDisplayName('');
    setUsername('');
    setPassword('');
    setShowFormPassword(true);
    setRole('advisor');
    setActive(true);
    setFormError(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (user: AppUser) => {
    setEditingUserId(user.id);
    setDisplayName(user.displayName);
    setUsername(user.username);
    setPassword(user.password);
    setShowFormPassword(true);
    setRole(user.role);
    setActive(user.active);
    setFormError(null);
    setIsFormOpen(true);
  };

  const handleCancelForm = () => {
    setIsFormOpen(false);
    setEditingUserId(null);
    setFormError(null);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanName = displayName.trim();
    const cleanUsername = username.trim();
    const cleanPassword = password;

    if (!cleanName) {
      setFormError('El nombre completo del asesor es obligatorio.');
      return;
    }
    if (!cleanUsername || cleanUsername.length < 3) {
      setFormError('El usuario de acceso debe tener al menos 3 caracteres.');
      return;
    }
    if (!/^[a-zA-Z0-9._-]+$/.test(cleanUsername)) {
      setFormError('El usuario solo puede contener letras, números, puntos, guiones o guion bajo (sin espacios).');
      return;
    }
    if (!cleanPassword || cleanPassword.length < 4) {
      setFormError('La contraseña debe tener al menos 4 caracteres.');
      return;
    }

    // Check duplicate username
    const duplicate = users.find(
      (u) =>
        u.username.trim().toLowerCase() === cleanUsername.toLowerCase() &&
        u.id !== editingUserId
    );
    if (duplicate) {
      setFormError(`El usuario "${cleanUsername}" ya está asignado a ${duplicate.displayName}.`);
      return;
    }

    const existingUser = editingUserId ? users.find((u) => u.id === editingUserId) : null;
    const targetId =
      editingUserId ||
      `usr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

    setIsSaving(true);
    try {
      await saveAppUserToFirestore({
        id: targetId,
        displayName: cleanName,
        username: cleanUsername,
        password: cleanPassword,
        role: targetId === MASTER_USER_ID ? 'master' : role,
        active: targetId === MASTER_USER_ID || targetId === loggedInUser.id ? true : active,
        createdAt: existingUser?.createdAt,
      });

      onShowToast(
        editingUserId
          ? `Usuario "${cleanName}" actualizado correctamente`
          : `Usuario "${cleanName}" dado de alta en la nube`,
        'success'
      );
      setIsFormOpen(false);
      setEditingUserId(null);
    } catch {
      setFormError('Error al guardar el usuario en la nube. Intenta de nuevo.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteUser = async (user: AppUser) => {
    if (user.id === MASTER_USER_ID || user.id === loggedInUser.id) {
      onShowToast('No es posible eliminar la cuenta maestra activa.', 'error');
      return;
    }
    try {
      await deleteAppUserFromFirestore(user.id);
      setConfirmDeleteId(null);
      onShowToast(`Usuario "${user.displayName}" eliminado permanentemente`, 'success');
    } catch {
      onShowToast('Error al eliminar usuario', 'error');
    }
  };

  const toggleReveal = (userId: string) => {
    setRevealedIds((prev) => ({
      ...prev,
      [userId]: !prev[userId],
    }));
  };

  const handleCopyCredentials = async (user: AppUser) => {
    const text = `Acceso Cartera MMC\nNombre: ${user.displayName}\nUsuario: ${user.username}\nContraseña: ${user.password}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(user.id);
      onShowToast(`Credenciales de ${user.displayName} copiadas`, 'success');
      setTimeout(() => setCopiedId(null), 2200);
    } catch {
      onShowToast('No se pudo copiar al portapapeles', 'error');
    }
  };

  const filteredUsers = users.filter((u) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      u.displayName.toLowerCase().includes(q) ||
      u.username.toLowerCase().includes(q) ||
      u.role.toLowerCase().includes(q)
    );
  });

  const isPrimaryMaster = editingUserId === MASTER_USER_ID;
  const isEditingSelf = editingUserId === loggedInUser.id;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full border border-slate-200 overflow-hidden my-6 flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="bg-[#002b49] text-white px-6 py-4 flex items-center justify-between border-b border-blue-900">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shadow-xs">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold tracking-tight flex items-center gap-2">
                Administración de Usuarios y Contraseñas
                <span className="text-[10.5px] bg-amber-400 text-slate-950 font-black px-2 py-0.5 rounded-full uppercase">
                  Maestro
                </span>
              </h2>
              <p className="text-xs text-blue-200">
                Da de alta, edita, elimina cuentas y asigna o consulta contraseñas de acceso.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-blue-200 hover:text-white p-1.5 rounded-lg hover:bg-blue-900/50 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-5">
          {/* Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar usuario o asesor..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-900 focus:outline-hidden"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setShowAllPasswords(!showAllPasswords)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                  showAllPasswords
                    ? 'bg-amber-50 border-amber-300 text-amber-900'
                    : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {showAllPasswords ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5 text-amber-700" />
                    <span>Ocultar Todas las Contraseñas</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5 text-slate-600" />
                    <span>Consultar Todas las Contraseñas</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleOpenCreate}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#003366] hover:bg-[#002244] text-white rounded-lg text-xs font-bold shadow-xs transition-colors cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                <span>Dar de Alta Usuario</span>
              </button>
            </div>
          </div>

          {/* Add / Edit Form Panel */}
          {isFormOpen && (
            <form
              onSubmit={handleSaveUser}
              className="bg-blue-50/70 border border-blue-200 rounded-xl p-4 sm:p-5 space-y-4 shadow-2xs"
            >
              <div className="flex items-center justify-between border-b border-blue-200/70 pb-2.5">
                <h3 className="text-xs sm:text-sm font-bold text-blue-950 uppercase tracking-wide flex items-center gap-2">
                  {editingUserId ? (
                    <>
                      <Edit2 className="w-4 h-4 text-blue-800" />
                      Editar Usuario y Contraseña
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-4 h-4 text-blue-800" />
                      Registrar Nuevo Usuario
                    </>
                  )}
                </h3>
                <button
                  type="button"
                  onClick={handleCancelForm}
                  className="text-xs text-slate-500 hover:text-slate-800 font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
              </div>

              {formError && (
                <div className="flex items-center gap-2 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Nombre Completo / Asesor *
                  </label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Ej. Laura Gómez"
                    className="w-full text-xs py-2 px-3 bg-white border border-slate-300 rounded-lg text-slate-900 focus:ring-2 focus:ring-blue-900 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Usuario de Acceso (sin espacios) *
                  </label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value.replace(/\s+/g, ''))}
                    placeholder="Ej. lgomez"
                    className="w-full text-xs py-2 px-3 bg-white border border-slate-300 rounded-lg text-slate-900 font-mono focus:ring-2 focus:ring-blue-900 focus:outline-hidden"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[11px] font-bold text-slate-700">
                      Contraseña Asignada *
                    </label>
                    <button
                      type="button"
                      onClick={generateRandomPassword}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-800 hover:text-blue-950 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Generar aleatoria
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showFormPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mínimo 4 caracteres"
                      className="w-full text-xs py-2 pl-3 pr-9 bg-white border border-slate-300 rounded-lg text-slate-900 font-mono focus:ring-2 focus:ring-blue-900 focus:outline-hidden"
                    />
                    <button
                      type="button"
                      onClick={() => setShowFormPassword(!showFormPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showFormPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Rol en el Sistema
                    </label>
                    <select
                      value={role}
                      disabled={isPrimaryMaster || isEditingSelf}
                      onChange={(e) => setRole(e.target.value as UserRole)}
                      className="w-full text-xs py-2 px-2.5 bg-white border border-slate-300 rounded-lg text-slate-900 font-semibold disabled:bg-slate-100 disabled:text-slate-500 focus:ring-2 focus:ring-blue-900 focus:outline-hidden"
                    >
                      <option value="advisor">Asesor</option>
                      <option value="master">Maestro (Admin)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Estatus de Cuenta
                    </label>
                    <select
                      value={active ? 'active' : 'inactive'}
                      disabled={isPrimaryMaster || isEditingSelf}
                      onChange={(e) => setActive(e.target.value === 'active')}
                      className="w-full text-xs py-2 px-2.5 bg-white border border-slate-300 rounded-lg text-slate-900 font-semibold disabled:bg-slate-100 disabled:text-slate-500 focus:ring-2 focus:ring-blue-900 focus:outline-hidden"
                    >
                      <option value="active">Activo</option>
                      <option value="inactive">Suspendido</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleCancelForm}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-white rounded-lg border border-transparent hover:border-slate-300 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-lg text-xs font-bold shadow-xs transition-colors cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>
                    {isSaving
                      ? 'Guardando...'
                      : editingUserId
                      ? 'Guardar Cambios'
                      : 'Crear Usuario'}
                  </span>
                </button>
              </div>
            </form>
          )}

          {/* Users List */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs text-slate-500 px-1">
              <span className="font-bold uppercase tracking-wider flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" />
                Usuarios Registrados ({filteredUsers.length})
              </span>
              <span>Sincronizado en tiempo real</span>
            </div>

            {filteredUsers.length === 0 ? (
              <div className="text-center py-8 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-xs text-slate-400">
                No se encontraron usuarios que coincidan con "{searchTerm}".
              </div>
            ) : (
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden bg-white">
                {filteredUsers.map((user) => {
                  const isMasterAccount = user.role === 'master';
                  const isMainMaster = user.id === MASTER_USER_ID;
                  const isSelf = user.id === loggedInUser.id;
                  const isPasswordVisible = showAllPasswords || Boolean(revealedIds[user.id]);
                  const isConfirmingDelete = confirmDeleteId === user.id;

                  return (
                    <div
                      key={user.id}
                      className={`p-3.5 sm:px-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 transition-colors ${
                        !user.active
                          ? 'bg-rose-50/40'
                          : isMasterAccount
                          ? 'bg-amber-50/20'
                          : 'hover:bg-slate-50/80'
                      }`}
                    >
                      {/* User Info */}
                      <div className="flex items-start sm:items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 font-bold text-xs ${
                            isMasterAccount
                              ? 'bg-amber-100 text-amber-900 border border-amber-300'
                              : 'bg-blue-50 text-blue-900 border border-blue-200'
                          }`}
                        >
                          {isMasterAccount ? (
                            <Crown className="w-4 h-4 text-amber-700" />
                          ) : (
                            <Shield className="w-4 h-4 text-blue-700" />
                          )}
                        </div>

                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-bold text-slate-900 truncate">
                              {user.displayName}
                            </span>

                            {isMasterAccount ? (
                              <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-400/90 text-slate-950 uppercase">
                                {isMainMaster ? 'Maestro Principal' : 'Maestro'}
                              </span>
                            ) : (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 uppercase">
                                Asesor
                              </span>
                            )}

                            {user.active ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-full">
                                <CheckCircle2 className="w-2.5 h-2.5" /> Activo
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-1.5 py-0.5 rounded-full">
                                <Ban className="w-2.5 h-2.5" /> Suspendido
                              </span>
                            )}

                            {isSelf && (
                              <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded">
                                (Tú)
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-3 text-xs text-slate-500 flex-wrap">
                            <span>
                              Usuario:{' '}
                              <strong className="font-mono text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded">
                                {user.username}
                              </strong>
                            </span>
                            {user.updatedAt && (
                              <span className="text-[11px] text-slate-400">
                                Act: {user.updatedAt}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Password Inspection + Actions */}
                      <div className="flex flex-wrap items-center gap-2 justify-between lg:justify-end">
                        {/* Password box */}
                        <div className="inline-flex items-center gap-1.5 bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-1.5">
                          <KeyRound className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          <span className="text-[11px] text-slate-500 font-medium">Clave:</span>
                          <span className="font-mono text-xs font-bold text-slate-900 min-w-[90px] select-all">
                            {isPasswordVisible ? user.password : '••••••••'}
                          </span>

                          <button
                            type="button"
                            onClick={() => toggleReveal(user.id)}
                            className="p-1 text-slate-500 hover:text-blue-900 hover:bg-white rounded transition-colors cursor-pointer"
                            title={isPasswordVisible ? 'Ocultar contraseña' : 'Consultar contraseña'}
                          >
                            {isPasswordVisible ? (
                              <EyeOff className="w-3.5 h-3.5" />
                            ) : (
                              <Eye className="w-3.5 h-3.5" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleCopyCredentials(user)}
                            className="p-1 text-slate-500 hover:text-emerald-700 hover:bg-white rounded transition-colors cursor-pointer"
                            title="Copiar usuario y contraseña"
                          >
                            {copiedId === user.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>

                        {/* Edit / Delete Controls */}
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(user)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors cursor-pointer"
                            title="Editar usuario o cambiar contraseña"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                            <span>Editar</span>
                          </button>

                          {!isMainMaster && !isSelf && (
                            <>
                              {isConfirmingDelete ? (
                                <div className="inline-flex items-center gap-1 bg-rose-50 border border-rose-300 rounded-lg px-2 py-1">
                                  <span className="text-[11px] font-bold text-rose-800">
                                    ¿Eliminar?
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteUser(user)}
                                    className="px-2 py-0.5 bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold rounded cursor-pointer"
                                  >
                                    Sí
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="px-1.5 py-0.5 text-slate-600 hover:bg-white text-[11px] font-semibold rounded cursor-pointer"
                                  >
                                    No
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(user.id)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors cursor-pointer"
                                  title="Eliminar usuario"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span className="hidden sm:inline">Eliminar</span>
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 flex items-center justify-between flex-wrap gap-2">
          <p className="text-[11px] text-slate-500">
            Consejo: Puedes cambiar tu propia contraseña de Maestro en cualquier momento pulsando <strong>Editar</strong> en tu cuenta.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer"
          >
            Cerrar Panel
          </button>
        </div>
      </div>
    </div>
  );
};
