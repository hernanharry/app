import React, { useState } from 'react';
import { Button } from './ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Badge } from './ui/badge';
import { Plus } from '@phosphor-icons/react';
import TaskModal from './TaskModal';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

const ListView = ({ tasks, users, selectedProject, onTaskCreated, onTaskUpdated, onTaskDeleted }) => {
  const [selectedTask, setSelectedTask] = useState(null);
  const [showTaskModal, setShowTaskModal] = useState(false);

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

  const getStatusLabel = (status) => {
    const labels = {
      todo: 'Por Hacer',
      in_progress: 'En Progreso',
      review: 'En Revisión',
      done: 'Completada',
    };
    return labels[status] || status;
  };

  const getStatusColor = (status) => {
    const colors = {
      todo: 'bg-slate-100 text-slate-700 border-slate-200',
      in_progress: 'bg-blue-100 text-blue-700 border-blue-200',
      review: 'bg-amber-100 text-amber-700 border-amber-200',
      done: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    };
    return colors[status] || colors.todo;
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
    <div data-testid="list-view">
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-lg font-semibold text-slate-900">Lista de Tareas</h3>
        <Button onClick={handleNewTask} className="bg-rose-500 hover:bg-rose-600" data-testid="create-task-button">
          <Plus size={18} weight="bold" className="mr-2" />
          Nueva Tarea
        </Button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {tasks.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-slate-500">No hay tareas en este proyecto</p>
            <Button onClick={handleNewTask} variant="outline" className="mt-4">
              <Plus size={18} className="mr-2" />
              Crear primera tarea
            </Button>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[40%]">Tarea</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Prioridad</TableHead>
                <TableHead>Asignado</TableHead>
                <TableHead>Fecha Límite</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tasks.map((task) => {
                const assignedUser = users.find((u) => u.id === task.assigned_to);
                return (
                  <TableRow
                    key={task.id}
                    onClick={() => handleTaskClick(task)}
                    className="cursor-pointer hover:bg-slate-50"
                    data-testid={`task-row-${task.id}`}
                  >
                    <TableCell>
                      <div>
                        <p className="font-medium text-slate-900">{task.title}</p>
                        {task.description && (
                          <p className="text-sm text-slate-500 mt-1 line-clamp-1">{task.description}</p>
                        )}
                        {task.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {task.tags.map((tag) => (
                              <Badge key={tag} variant="outline" className="text-xs">
                                {tag}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={`border ${getStatusColor(task.status)}`}>
                        {getStatusLabel(task.status)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={getPriorityColor(task.priority)}>
                        {getPriorityLabel(task.priority)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {assignedUser ? (
                        <div className="flex items-center space-x-2">
                          <Avatar className="w-8 h-8">
                            <AvatarImage src={assignedUser.avatar} />
                            <AvatarFallback className="text-xs">
                              {assignedUser.name.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-sm">{assignedUser.name}</span>
                        </div>
                      ) : (
                        <span className="text-sm text-slate-400">Sin asignar</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {task.due_date ? (
                        <span className="text-sm">
                          {format(new Date(task.due_date), "d 'de' MMMM, yyyy", { locale: es })}
                        </span>
                      ) : (
                        <span className="text-sm text-slate-400">Sin fecha</span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>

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

export default ListView;