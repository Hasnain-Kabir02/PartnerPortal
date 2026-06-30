import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Layers, Plus, Calendar, CheckSquare, X, AlertCircle } from 'lucide-react';

const Projects = () => {
  const { user, API_URL } = useAuth();
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [milestones, setMilestones] = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [loadingMilestones, setLoadingMilestones] = useState(false);
  
  // Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [taskName, setTaskName] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskDueDate, setTaskDueDate] = useState('');
  const [formError, setFormError] = useState('');

  const boardColumns = [
    { id: 'To Do', title: 'To Do', color: 'bg-gray-400 dark:bg-gray-600' },
    { id: 'In Progress', title: 'In Progress', color: 'bg-primary' },
    { id: 'Review', title: 'Under Review', color: 'bg-orange-500' },
    { id: 'Done', title: 'Completed', color: 'bg-green-500' }
  ];

  // Fetch projects list
  const fetchProjects = async () => {
    try {
      const res = await fetch(`${API_URL}/projects`, { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setProjects(data.projects);
        if (data.projects.length > 0) {
          setSelectedProject(data.projects[0]);
        }
      }
    } catch (err) {
      console.error('Failed to fetch projects:', err);
    } finally {
      setLoadingProjects(false);
    }
  };

  // Fetch milestones/tasks for a project
  const fetchMilestones = async (projectId) => {
    if (!projectId) return;
    setLoadingMilestones(true);
    try {
      const res = await fetch(`${API_URL}/projects/${projectId}/milestones`, { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setMilestones(data.milestones);
      }
    } catch (err) {
      console.error('Failed to fetch milestones:', err);
    } finally {
      setLoadingMilestones(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  useEffect(() => {
    if (selectedProject) {
      fetchMilestones(selectedProject.id);
    }
  }, [selectedProject]);

  // HTML5 Drag and drop handlers
  const handleDragStart = (e, milestoneId) => {
    e.dataTransfer.setData('text/plain', milestoneId.toString());
    e.currentTarget.classList.add('dragging');
  };

  const handleDragEnd = (e) => {
    e.currentTarget.classList.remove('dragging');
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = async (e, targetStatus) => {
    e.preventDefault();
    const milestoneId = parseInt(e.dataTransfer.getData('text/plain'));
    if (!milestoneId) return;

    // Find dragged milestone
    const draggedM = milestones.find(m => m.id === milestoneId);
    if (!draggedM || draggedM.status === targetStatus) return;

    // Optimistically update status
    const originalMilestones = [...milestones];
    setMilestones(milestones.map(m => m.id === milestoneId ? { ...m, status: targetStatus, completed_at: targetStatus === 'Done' ? new Date() : null } : m));

    try {
      const res = await fetch(`${API_URL}/projects/milestones/${milestoneId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: targetStatus }),
        credentials: 'include',
      });

      if (!res.ok) {
        throw new Error('Failed to update task status');
      }

      fetchMilestones(selectedProject.id); // Reload to sync notifications/completion details
    } catch (err) {
      console.error(err);
      setMilestones(originalMilestones); // Revert
    }
  };

  const handleAddTask = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!taskName || !taskDueDate) {
      setFormError('Task name and due date are required.');
      return;
    }

    try {
      const res = await fetch(`${API_URL}/projects/${selectedProject.id}/milestones`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: taskName,
          description: taskDesc,
          due_date: taskDueDate,
        }),
        credentials: 'include',
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Failed to create task.');
      }

      setTaskName('');
      setTaskDesc('');
      setTaskDueDate('');
      setShowAddModal(false);
      
      // Refresh list
      fetchMilestones(selectedProject.id);
    } catch (err) {
      setFormError(err.message);
    }
  };

  const getMilestonesByStatus = (status) => {
    return milestones.filter(m => m.status === status);
  };

  if (loadingProjects) {
    return (
      <div className="flex items-center justify-center h-96 text-gray-500 dark:text-gray-400">
        Loading project tracking...
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-10rem)] border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden bg-white dark:bg-[#111827]/30 backdrop-blur-md">
      {/* Projects list left panel */}
      <div className="w-1/4 border-r border-gray-200 dark:border-gray-800 flex flex-col bg-gray-50/50 dark:bg-gray-900/10">
        <div className="p-4 border-b border-gray-200 dark:border-gray-800 text-left">
          <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-100 flex items-center gap-2">
            <Layers className="w-4 h-4 text-primary" />
            <span>Active Projects</span>
          </h2>
        </div>
        <div className="flex-1 overflow-y-auto divide-y divide-gray-100 dark:divide-gray-800/40">
          {projects.length === 0 ? (
            <div className="p-6 text-center text-xs text-gray-400 dark:text-gray-500">
              No active projects.
            </div>
          ) : (
            projects.map((proj) => (
              <button
                key={proj.id}
                onClick={() => setSelectedProject(proj)}
                className={`w-full text-left p-4 hover:bg-gray-100 dark:hover:bg-gray-800/40 transition-colors duration-150 flex flex-col gap-1 cursor-pointer ${
                  selectedProject?.id === proj.id ? 'bg-primary/5 dark:bg-primary/5 border-l-4 border-primary' : 'border-l-4 border-transparent'
                }`}
              >
                <span className="text-xs font-bold text-gray-800 dark:text-gray-200 line-clamp-1">{proj.name}</span>
                <span className="text-[10px] text-gray-450 dark:text-gray-550 truncate">Company: {proj.client_company}</span>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Milestones Jira board right panel */}
      <div className="flex-1 flex flex-col bg-white dark:bg-[#090d16]/30">
        {selectedProject ? (
          <>
            {/* Board Header */}
            <div className="p-4 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between text-left">
              <div>
                <h3 className="text-sm font-bold text-gray-800 dark:text-gray-100">{selectedProject.name}</h3>
                <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-0.5">
                  Client Company: {selectedProject.client_company} | Manager: {selectedProject.psm_name}
                </p>
              </div>
              {user.role === 'psm' && (
                <button
                  onClick={() => setShowAddModal(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-primary to-[#00a2ff] hover:from-primary-hover text-gray-950 font-bold text-[10px] rounded-lg shadow cursor-pointer active:scale-[0.98] transition-all duration-150"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[3]" />
                  <span>Add Task</span>
                </button>
              )}
            </div>

            {/* Jira Columns Board */}
            {loadingMilestones ? (
              <div className="flex-1 flex items-center justify-center text-xs text-gray-400 dark:text-gray-500">
                Loading task board...
              </div>
            ) : (
              <div className="flex-1 p-6 grid grid-cols-1 md:grid-cols-4 gap-4 overflow-y-auto">
                {boardColumns.map((col) => {
                  const colMilestones = getMilestonesByStatus(col.id);
                  return (
                    <div
                      key={col.id}
                      onDragOver={handleDragOver}
                      onDrop={(e) => handleDrop(e, col.id)}
                      className="bg-gray-50/50 dark:bg-gray-900/10 border border-gray-150 dark:border-gray-800/80 rounded-2xl p-3 flex flex-col min-w-[160px] h-full overflow-hidden"
                    >
                      {/* Column Title */}
                      <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-850 pb-2 mb-3">
                        <div className="flex items-center gap-2 text-left">
                          <span className={`w-2.5 h-2.5 rounded-full ${col.color}`}></span>
                          <h4 className="text-xs font-bold text-gray-800 dark:text-gray-200">{col.title}</h4>
                        </div>
                        <span className="text-[9px] font-bold text-gray-400 dark:text-gray-500 bg-gray-150/50 dark:bg-gray-800 px-1.5 py-0.5 rounded-full">
                          {colMilestones.length}
                        </span>
                      </div>

                      {/* Column Task Cards */}
                      <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                        {colMilestones.map((m) => (
                          <div
                            key={m.id}
                            draggable
                            onDragStart={(e) => handleDragStart(e, m.id)}
                            onDragEnd={handleDragEnd}
                            className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800/80 rounded-xl p-3 shadow-sm cursor-grab active:cursor-grabbing hover:border-primary/45 dark:hover:border-primary/45 transition-all duration-200 text-left space-y-2"
                          >
                            <h5 className="text-xs font-bold text-gray-800 dark:text-gray-100 leading-snug">{m.name}</h5>
                            {m.description && (
                              <p className="text-[10px] text-gray-400 dark:text-gray-500 leading-relaxed line-clamp-2">
                                {m.description}
                              </p>
                            )}
                            <div className="flex items-center gap-1 text-[9px] text-gray-400 dark:text-gray-500 pt-1.5 border-t border-gray-100 dark:border-gray-850">
                              <Calendar className="w-3.5 h-3.5 text-primary" />
                              <span>Due: {new Date(m.due_date).toLocaleDateString()}</span>
                            </div>
                          </div>
                        ))}
                        {colMilestones.length === 0 && (
                          <div className="h-24 flex items-center justify-center text-[9px] text-gray-450 dark:text-gray-550 border border-dashed border-gray-150 dark:border-gray-850 rounded-xl">
                            No tasks
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-400 dark:text-gray-500 p-6">
            <CheckSquare className="w-10 h-10 stroke-[1.5] text-primary/30 mb-2" />
            <p className="text-xs font-semibold">Select a project from the left pane to view its milestones task board.</p>
          </div>
        )}
      </div>

      {/* Add Task Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl w-full max-w-md p-6 relative shadow-2xl space-y-4">
            <button
              onClick={() => setShowAddModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="text-left">
              <h3 className="text-base font-bold text-gray-800 dark:text-gray-100">Add Milestone Deliverable</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Generate a new task on the project tracking board.</p>
            </div>

            {formError && (
              <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 rounded-xl p-3 text-xs text-red-400">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleAddTask} className="space-y-4 text-left">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-500 dark:text-gray-400">Task Name</label>
                <input
                  type="text"
                  required
                  value={taskName}
                  onChange={(e) => setTaskName(e.target.value)}
                  placeholder="e.g., API Authentication Setup"
                  className="px-3.5 py-2.5 text-xs bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:border-primary focus:outline-none text-gray-800 dark:text-gray-200"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-500 dark:text-gray-400">Target Due Date</label>
                <input
                  type="date"
                  required
                  value={taskDueDate}
                  onChange={(e) => setTaskDueDate(e.target.value)}
                  className="px-3.5 py-2.5 text-xs bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:border-primary focus:outline-none text-gray-800 dark:text-gray-200"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-500 dark:text-gray-400">Task Description</label>
                <textarea
                  value={taskDesc}
                  onChange={(e) => setTaskDesc(e.target.value)}
                  placeholder="Explain the scope and outcomes of this task..."
                  rows="3"
                  className="px-3.5 py-2.5 text-xs bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:border-primary focus:outline-none text-gray-800 dark:text-gray-200 resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-gradient-to-r from-primary to-[#00a2ff] hover:from-primary-hover text-gray-950 font-bold text-xs rounded-xl shadow-lg shadow-primary/20 cursor-pointer active:scale-[0.98] transition-all duration-150 mt-4"
              >
                Create Task
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Projects;
