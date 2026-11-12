import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import {
  getProtocolsForPatient,
  archiveProtocol,
  createProtocol,
} from '../../data/db';
import { useProtocolRunStore } from '../../data/stores/protocolStore';
import { useToast } from '../../ui/toastStore';
import ConfirmDialog from '../../ui/ConfirmDialog';
import type { SessionProtocol } from '../../core/types';

interface ProtocolListProps {
  patientId: string;
}

export default function ProtocolList({ patientId }: ProtocolListProps) {
  const navigate = useNavigate();
  const toast = useToast();
  const startRun = useProtocolRunStore((s) => s.startRun);
  const [protocols, setProtocols] = useState<SessionProtocol[]>([]);
  const [toArchive, setToArchive] = useState<SessionProtocol | null>(null);

  const load = useCallback(
    () => getProtocolsForPatient(patientId).then(setProtocols),
    [patientId],
  );

  useEffect(() => {
    load();
  }, [load]);

  const handleRun = (proto: SessionProtocol) => {
    startRun(proto);
    navigate(`/therapist/patient/${patientId}/protocol/${proto.id}/run`);
  };

  const handleDuplicate = async (proto: SessionProtocol) => {
    const copy: SessionProtocol = {
      ...proto,
      id: crypto.randomUUID(),
      name: `${proto.name} (copie)`,
      createdAt: new Date(),
      updatedAt: new Date(),
      lastRunAt: undefined,
      runCount: 0,
    };
    await createProtocol(copy);
    toast.success('Protocole dupliqué');
    load();
  };

  const confirmArchive = async () => {
    if (!toArchive) return;
    await archiveProtocol(toArchive.id);
    toast.success('Protocole archivé');
    setToArchive(null);
    load();
  };

  return (
    <div className="bg-gray-800 rounded-2xl p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-white">
          Protocoles de séance ({protocols.length})
        </h3>
        <button
          onClick={() =>
            navigate(`/therapist/patient/${patientId}/protocol/new`)
          }
          className="px-4 py-2 bg-indigo-600 text-white text-sm rounded-xl font-semibold hover:bg-indigo-700 transition"
        >
          + Nouveau protocole
        </button>
      </div>

      {protocols.length === 0 ? (
        <div className="text-center py-8 text-gray-500 text-sm">
          Aucun protocole. Crée un modèle de séance réutilisable.
        </div>
      ) : (
        <div className="space-y-3">
          {protocols.map((proto) => (
            <div
              key={proto.id}
              className="bg-gray-700/40 rounded-xl p-4 flex items-center gap-4"
            >
              <div className="flex-1 min-w-0">
                <div className="text-white font-semibold truncate">{proto.name}</div>
                {proto.description && (
                  <div className="text-xs text-gray-400 truncate">
                    {proto.description}
                  </div>
                )}
                <div className="text-xs text-gray-500 mt-1">
                  {proto.exerciseIds.length} exercice(s) · {proto.runCount} exécution(s)
                  {proto.lastRunAt && (
                    <> · dernière: {new Date(proto.lastRunAt).toLocaleDateString('fr-FR')}</>
                  )}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleRun(proto)}
                  className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-sm font-semibold hover:bg-emerald-700 transition"
                  title="Lancer le protocole"
                >
                  ▶ Lancer
                </button>
                <button
                  onClick={() =>
                    navigate(
                      `/therapist/patient/${patientId}/protocol/${proto.id}`,
                    )
                  }
                  className="px-3 py-1.5 bg-gray-600 text-white rounded-lg text-sm hover:bg-gray-500 transition"
                  title="Modifier"
                >
                  ✎
                </button>
                <button
                  onClick={() => handleDuplicate(proto)}
                  className="px-3 py-1.5 bg-gray-600 text-white rounded-lg text-sm hover:bg-gray-500 transition"
                  title="Dupliquer"
                >
                  ⎘
                </button>
                <button
                  onClick={() => setToArchive(proto)}
                  className="px-3 py-1.5 bg-gray-600 text-gray-300 rounded-lg text-sm hover:bg-red-600 hover:text-white transition"
                  title="Archiver"
                >
                  🗄
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={toArchive !== null}
        title="Archiver ce protocole ?"
        message={`Le protocole « ${toArchive?.name} » sera masqué mais conservé pour l'historique.`}
        confirmLabel="Archiver"
        danger
        onConfirm={confirmArchive}
        onCancel={() => setToArchive(null)}
      />
    </div>
  );
}
