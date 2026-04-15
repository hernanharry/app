import React, { useState } from 'react';
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd';
import { Button } from './ui/button';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Badge } from './ui/badge';
import { Plus, Calendar, Flag, User, Paperclip } from '@phosphor-icons/react';
import TaskModal from './TaskModal';
import axios from 'axios';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

const KanbanView = ({ tasks, users, selectedProject, onTaskCreated, onTaskUpdated, onTaskDeleted }) => {
  const [selectedTask, setSelectedTask] = useState(null);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

  const columns = [
    { id: 'todo', title: 'Por Hacer', color: 'bg-slate-100' },
    { id: 'in_progress', title: 'En Progreso', color: 'bg-blue-50' },
    { id: 'review', title: 'En Revisión', color: 'bg-amber-50' },
    { id: 'done', title: 'Completada', color: 'bg-emerald-50' },
  ];

  const getTasksByStatus = (status) => tasks.filter((task) => task.status === status);

  const getPriorityColor = (priority) => {
    const colors = {
      urgent: 'bg-rose-100 text-rose-700',
      high: 'bg-orange-100 text-orange-700',
      medium: 'bg-amber-100 text-amber-700',
      low: 'bg-emerald-100 text-emerald-700',
    };
    return colors[priority] || colors.medium;
  };

  const getPriorityLabel = (priority) => {
    const labels = {
      urgent: 'Urgente',
      high: 'Alta',
      medium: 'Media',
      low: 'Baja',
    };
    return labels[priority] || 'Media';
  };

  const handleDragEnd = async (result) => {
    if (!result.destination) return;

    const { source, destination, draggableId } = result;
    if (source.droppableId === destination.droppableId) return;

    const task = tasks.find((t) => t.id === draggableId);
    if (!task) return;

    try {
      const { data } = await axios.patch(
        `${API}/tasks/${task.id}`,
        { status: destination.droppableId },
        { withCredentials: true }
      );
      onTaskUpdated(data);
      toast.success('Tarea movida');
    } catch (error) {
      toast.error('Error al mover la tarea');
    }
  };

  const handleTaskClick = (task) => {
    setSelectedTask(task);
    setShowTaskModal(true);
  };

  const handleNewTask = () => {
    setSelectedTask(null);
    setShowTaskModal(true);
  };

  const handleCloseModal = () => {
    setShowTaskModal(false);
    setSelectedTask(null);
  };

  return (
    <div data-testid="kanban-view">
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-lg font-semibold text-slate-900">Tablero Kanban</h3>
        <Button onClick={handleNewTask} className="bg-rose-500 hover:bg-rose-600" data-testid="create-task-button">
          <Plus size={18} weight="bold" className="mr-2" />
          Nueva Tarea
        </Button>
      </div>

      <DragDropContext onDragEnd={handleDragEnd}>
        <div className="flex space-x-6 overflow-x-auto pb-4" data-testid="kanban-columns">
          {columns.map((column) => {
            const columnTasks = getTasksByStatus(column.id);
            return (
              <Droppable key={column.id} droppableId={column.id} isDropDisabled={false}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={`w-80 shrink-0 ${column.color} rounded-xl p-4 kanban-column transition-colors ${
                      snapshot.isDraggingOver ? 'ring-2 ring-rose-300' : ''
                    }`}
                    data-testid={`kanban-column-${column.id}`}
                  >
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-semibold text-slate-900">{column.title}</h4>
                      <span className="text-sm text-slate-500 bg-white rounded-full px-2 py-1">
                        {columnTasks.length}
                      </span>
                    </div>

                    <div className="space-y-3">
                      {columnTasks.map((task, index) => {
                        const assignedUser = users.find((u) => u.id === task.assigned_to);
                        return (
                          <Draggable key={task.id} draggableId={task.id} index={index}>
                            {(provided, snapshot) => (
                              <div
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                {...provided.dragHandleProps}
                                onClick={() => handleTaskClick(task)}
                                className={`bg-white rounded-lg shadow-sm border border-slate-200 p-4 cursor-pointer task-card ${
                                  snapshot.isDragging ? 'shadow-lg' : ''
                                }`}
                                data-testid={`task-card-${task.id}`}
                              >
                                <div className="space-y-3">
                                  <div>
                                    <h5 className="font-medium text-slate-900 text-sm">{task.title}</h5>
                                    {task.description && (
                                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                                        {task.description}
                                      </p>
                                    )}
                                  </div>

                                  <div className="flex flex-wrap gap-1">
                                    <Badge className={`text-xs ${getPriorityColor(task.priority)}`}>
                                      {getPriorityLabel(task.priority)}
                                    </Badge>
                                    {task.tags.map((tag) => (
                                      <Badge key={tag} variant="outline" className="text-xs">
                                        {tag}
                                      </Badge>
                                    ))}
                                  </div>

                                  <div className="flex items-center justify-between text-xs text-slate-500">
                                    <div className="flex items-center space-x-2">
                                      {task.due_date && (
                                        <div className="flex items-center space-x-1">
                                          <Calendar size={14} />
                                          <span>{format(new Date(task.due_date), 'd MMM', { locale: es })}</span>
                                        </div>
                                      )}
                                      {task.attachments && task.attachments.length > 0 && (
                                        <div className="flex items-center space-x-1">
                                          <Paperclip size={14} />
                                          <span>{task.attachments.length}</span>
                                        </div>
                                      )}
                                    </div>
                                    {assignedUser && (
                                      <Avatar className="w-6 h-6">
                                        <AvatarImage src={assignedUser.avatar} />
                                        <AvatarFallback className="text-xs">
                                          {assignedUser.name.charAt(0)}
                                        </AvatarFallback>
                                      </Avatar>
                                    )}
                                  </div>
                                </div>
                              </div>
                            )}
                          </Draggable>
                        );
                      })}
                      {provided.placeholder}
                    </div>
                  </div>
                )}
              </Droppable>
            );
          })}
        </div>
      </DragDropContext>

      <TaskModal
        open={showTaskModal}
        onClose={handleCloseModal}
        task={selectedTask}
        users={users}
        projectId={selectedProject}
        onTaskCreated={onTaskCreated}
        onTaskUpdated={onTaskUpdated}
        onTaskDeleted={onTaskDeleted}
      />
    </div>
  );
};

export default KanbanView;