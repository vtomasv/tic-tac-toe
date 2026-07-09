'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';

interface AgentInfo {
  id: string;
  name: string;
  type: 'basic' | 'tool' | 'expert';
  model?: string;
  prompt?: string;
}

const typeLabels: Record<string, string> = {
  basic: 'Básico',
  tool: 'Tool-using',
  expert: 'Experto',
};

export default function AgentsPage() {
  const [agents, setAgents] = useState<AgentInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ name: '', model: '', prompt: '' });

  useEffect(() => {
    fetchAgents();
  }, []);

  const fetchAgents = async () => {
    try {
      const res = await fetch('/api/agents');
      const data = await res.json();
      setAgents(data);
    } catch (err) {
      console.error('Failed to fetch agents:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (agent: AgentInfo) => {
    setEditingId(agent.id);
    setEditForm({
      name: agent.name,
      model: agent.model ?? 'gemma4:e4b',
      prompt: agent.prompt ?? '',
    });
  };

  const handleSave = async () => {
    try {
      await fetch(`/api/agents/${editingId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      });
      setEditingId(null);
      fetchAgents();
    } catch (err) {
      console.error('Failed to update agent:', err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Eliminar este agente?')) return;
    try {
      await fetch(`/api/agents/${id}`, { method: 'DELETE' });
      fetchAgents();
    } catch (err) {
      console.error('Failed to delete agent:', err);
    }
  };

  const handleCreate = async () => {
    const name = prompt('Nombre del nuevo agente:');
    if (!name) return;

    const typePrompt = 'Tipo de agente (basic/tool/expert):';
    const type = prompt(typePrompt, 'basic');

    try {
      await fetch('/api/agents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, type }),
      });
      fetchAgents();
    } catch (err) {
      console.error('Failed to create agent:', err);
    }
  };

  return (
    <div className="flex flex-col min-h-screen">
      <header className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <nav className="max-w-5xl mx-auto flex items-center justify-between">
          <Link href="/dashboard" className="text-xl font-bold">
            ← Volver
          </Link>
          <h1 className="text-lg font-semibold">⚙️ Agentes</h1>
        </nav>
      </header>

      <main className="flex-1 max-w-3xl mx-auto w-full px-6 py-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold">Gestión de Agentes</h2>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleCreate}
            className="px-4 py-2 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-lg font-semibold text-sm"
          >
            + Nuevo Agente
          </motion.button>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin w-8 h-8 border-2 border-zinc-400 dark:border-zinc-600 border-t-transparent rounded-full" />
          </div>
        ) : agents.length === 0 ? (
          <p className="text-zinc-500 text-center py-12">No hay agentes registrados.</p>
        ) : (
          <div className="space-y-4">
            {agents.map((agent) => (
              <motion.div
                key={agent.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-6 shadow-sm"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="font-bold text-lg">{agent.name}</h3>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        agent.type === 'basic'
                          ? 'bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300'
                          : agent.type === 'tool'
                            ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300'
                            : 'bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300'
                      }`}>
                        {typeLabels[agent.type] ?? agent.type}
                      </span>
                    </div>

                    <p className="text-sm text-zinc-500 mb-1">Modelo: {agent.model ?? 'gemma4:e4b'}</p>

                    {agent.prompt && (
                      <p className="text-sm text-zinc-600 dark:text-zinc-400 line-clamp-2 mt-2">
                        {agent.prompt}
                      </p>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => handleEdit(agent)}
                      className="px-3 py-1 text-sm border border-zinc-300 dark:border-zinc-700 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                    >
                      Editar
                    </button>
                    <button
                      onClick={() => handleDelete(agent.id)}
                      className="px-3 py-1 text-sm border border-red-300 dark:border-red-800 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950 transition-colors"
                    >
                      Eliminar
                    </button>
                  </div>
                </div>

                {/* Edit form */}
                {editingId === agent.id && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="mt-4 pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-3"
                  >
                    <div>
                      <label className="block text-sm font-medium mb-1">Nombre</label>
                      <input
                        type="text"
                        value={editForm.name}
                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                        className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-900"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-1">Modelo Ollama</label>
                      <input
                        type="text"
                        value={editForm.model}
                        onChange={(e) => setEditForm({ ...editForm, model: e.target.value })}
                        className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-900"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-1">Prompt del sistema</label>
                      <textarea
                        value={editForm.prompt}
                        onChange={(e) => setEditForm({ ...editForm, prompt: e.target.value })}
                        rows={4}
                        className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-900 resize-y"
                      />
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={handleSave}
                        className="px-4 py-2 bg-green-600 text-white rounded-lg font-semibold text-sm hover:bg-green-700 transition-colors"
                      >
                        Guardar
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                      >
                        Cancelar
                      </button>
                    </div>
                  </motion.div>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </main>

      <footer className="px-6 py-4 border-t border-zinc-200 dark:border-zinc-800 text-center text-sm text-zinc-500">
        Construido con Next.js 16 + LangChain + Ollama
      </footer>
    </div>
  );
}
