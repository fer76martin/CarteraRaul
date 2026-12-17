import React, { useState } from 'react';
import { User, Check, Edit2, Plus, CheckCircle, X } from 'lucide-react';

interface UserSelectorProps {
  currentUser: string;
  onUserChange: (name: string) => void;
  teamMembers?: string[];
  onUpdateTeamMembers?: (members: string[]) => void;
}

const DEFAULT_MEMBERS = ['Raul Ramirez', 'Asesor 2', 'Asesor 3'];

export const UserSelector: React.FC<UserSelectorProps> = ({
  currentUser,
  onUserChange,
  teamMembers = DEFAULT_MEMBERS,
  onUpdateTeamMembers,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingName, setEditingName] = useState('');
  const [newMemberName, setNewMemberName] = useState('');
  const [isAddingNew, setIsAddingNew] = useState(false);

  const members = teamMembers && teamMembers.length > 0 ? teamMembers : DEFAULT_MEMBERS;

  const handleSelect = (name: string) => {
    onUserChange(name);
    setIsOpen(false);
  };

  const handleStartEdit = (index: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingIndex(index);
    setEditingName(members[index] || '');
  };

  const handleCancelEdit = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingIndex(null);
    setEditingName('');
  };

  const handleSaveEdit = (index: number, e?: React.FormEvent | React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const cleanName = editingName.trim();
    if (!cleanName) return;

    const oldName = members[index];
    const updated = [...members];
    updated[index] = cleanName;

    if (onUpdateTeamMembers) {
      onUpdateTeamMembers(updated);
    }

    // If active user was the edited slot, update active user immediately
    if (currentUser === oldName) {
      onUserChange(cleanName);
    }

    setEditingIndex(null);
    setEditingName('');
  };

  const handleAddNewMember = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newMemberName.trim();
    if (!name) return;

    const updated = [...members, name];
    if (onUpdateTeamMembers) {
      onUpdateTeamMembers(updated);
    }
    onUserChange(name);
    setNewMemberName('');
    setIsAddingNew(false);
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-950 text-xs font-bold transition-all shadow-2xs cursor-pointer"
        title="Seleccionar o cambiar qué asesor está capturando"
      >
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
        <User className="w-3.5 h-3.5 text-blue-800" />
        <span className="truncate max-w-[130px] sm:max-w-[160px]">{currentUser}</span>
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 mt-1.5 w-76 bg-white rounded-xl shadow-2xl border border-slate-200 py-2.5 z-50 animate-in fade-in zoom-in-95">
            <div className="px-3.5 pb-2 border-b border-slate-100">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                Asesores del Equipo
              </span>
              <p className="text-[10.5px] text-slate-400">
                Selecciona quién está capturando o personaliza los nombres con el lápiz ✏️.
              </p>
            </div>

            <div className="py-1.5 max-h-64 overflow-y-auto divide-y divide-slate-50">
              {members.map((name, index) => {
                const isSelected = currentUser === name;
                const isEditingThis = editingIndex === index;

                return (
                  <div
                    key={index}
                    className={`px-3 py-1.5 flex items-center justify-between transition-colors ${
                      isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    {isEditingThis ? (
                      <form
                        onSubmit={(e) => handleSaveEdit(index, e)}
                        className="flex items-center gap-1.5 w-full"
                      >
                        <input
                          type="text"
                          autoFocus
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') handleCancelEdit();
                          }}
                          className="flex-1 text-xs px-2 py-1 bg-white border border-blue-500 rounded font-semibold text-slate-800 focus:outline-hidden"
                          placeholder="Nombre del asesor..."
                        />
                        <button
                          type="submit"
                          className="p-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded transition-colors cursor-pointer"
                          title="Guardar nombre"
                        >
                          <CheckCircle className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={handleCancelEdit}
                          className="p-1 text-slate-400 hover:text-slate-600 rounded transition-colors cursor-pointer"
                          title="Cancelar"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </form>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => handleSelect(name)}
                          className="flex-1 text-left flex items-center gap-2 cursor-pointer py-0.5"
                          title={`Seleccionar a ${name}`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full ${
                              isSelected ? 'bg-blue-600 ring-2 ring-blue-300' : 'bg-slate-300'
                            }`}
                          />
                          <span
                            className={`text-xs truncate max-w-[170px] ${
                              isSelected ? 'text-blue-950 font-bold' : 'text-slate-700 font-medium'
                            }`}
                          >
                            {name}
                          </span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-blue-800 ml-auto" />}
                        </button>

                        <button
                          type="button"
                          onClick={(e) => handleStartEdit(index, e)}
                          className="p-1 text-slate-400 hover:text-blue-900 hover:bg-blue-100 rounded ml-1 transition-colors cursor-pointer"
                          title={`Personalizar nombre de "${name}"`}
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Add new collaborator option */}
            <div className="px-3 pt-2 border-t border-slate-100">
              {isAddingNew ? (
                <form onSubmit={handleAddNewMember} className="space-y-1.5">
                  <input
                    type="text"
                    required
                    autoFocus
                    value={newMemberName}
                    onChange={(e) => setNewMemberName(e.target.value)}
                    placeholder="Nombre del nuevo asesor..."
                    className="w-full text-xs p-1.5 border border-slate-300 rounded focus:ring-1 focus:ring-blue-900 focus:outline-hidden"
                  />
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setIsAddingNew(false)}
                      className="px-2 py-0.5 text-[11px] text-slate-500 hover:bg-slate-100 rounded cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="px-2.5 py-0.5 text-[11px] bg-blue-900 text-white rounded font-bold cursor-pointer hover:bg-blue-950"
                    >
                      Agregar
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsAddingNew(true)}
                  className="w-full text-left py-1 text-xs text-blue-900 font-semibold hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Agregar otro asesor...</span>
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
