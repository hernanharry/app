import React from 'react';
import { Badge } from './ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isAfter, isBefore } from 'date-fns';
import { es } from 'date-fns/locale';

const TimelineView = ({ tasks, projects }) => {
  const today = new Date();
  const monthStart = startOfMonth(today);
  const monthEnd = endOfMonth(today);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const tasksWithDates = tasks.filter((task) => task.due_date);

  const getTasksForDay = (day) => {
    return tasksWithDates.filter((task) => isSameDay(new Date(task.due_date), day));
  };

  const getPriorityColor = (priority) => {
    const colors = {
      urgent: 'border-l-rose-500 bg-rose-50',
      high: 'border-l-orange-500 bg-orange-50',
      medium: 'border-l-amber-500 bg-amber-50',
      low: 'border-l-emerald-500 bg-emerald-50',
    };
    return colors[priority] || colors.medium;
  };

  const getStatusColor = (status) => {
    const colors = {
      todo: 'bg-slate-100 text-slate-700',
      in_progress: 'bg-blue-100 text-blue-700',
      review: 'bg-amber-100 text-amber-700',
      done: 'bg-emerald-100 text-emerald-700',
    };
    return colors[status] || colors.todo;
  };

  return (
    <div data-testid="timeline-view">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-slate-900">
          Timeline - {format(today, "MMMM yyyy", { locale: es })}
        </h3>
        <p className="text-sm text-slate-600 mt-1">
          {tasksWithDates.length} tareas con fechas asignadas
        </p>
      </div>

      {tasksWithDates.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <p className="text-slate-500">No hay tareas con fechas límite asignadas</p>
        </div>
      ) : (
        <div className="space-y-8">
          {daysInMonth.map((day) => {
            const dayTasks = getTasksForDay(day);
            if (dayTasks.length === 0) return null;

            const isToday = isSameDay(day, today);
            const isPast = isBefore(day, today) && !isToday;

            return (
              <div key={day.toISOString()} className="relative" data-testid={`timeline-day-${format(day, 'yyyy-MM-dd')}`}>
                <div className="flex items-start space-x-4">
                  <div className={`sticky top-24 w-24 shrink-0 text-right pt-2 ${
                    isToday ? 'text-rose-600 font-semibold' : 'text-slate-600'
                  }`}>
                    <p className="text-2xl font-semibold">{format(day, 'd', { locale: es })}</p>
                    <p className="text-sm uppercase">{format(day, 'EEE', { locale: es })}</p>
                  </div>

                  <div className="flex-1 space-y-3">
                    {dayTasks.map((task) => {
                      const project = projects.find((p) => p.id === task.project_id);
                      return (
                        <div
                          key={task.id}
                          className={`bg-white rounded-lg border-l-4 ${getPriorityColor(task.priority)} p-4 shadow-sm hover:shadow-md transition-shadow ${
                            isPast && task.status !== 'done' ? 'opacity-75' : ''
                          }`}
                          data-testid={`timeline-task-${task.id}`}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center space-x-2 mb-2">
                                {project && (
                                  <div
                                    className="w-3 h-3 rounded-full"
                                    style={{ backgroundColor: project.color }}
                                  />
                                )}
                                <span className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                                  {project?.name || 'Sin proyecto'}
                                </span>
                              </div>
                              <h4 className="font-semibold text-slate-900 mb-1">{task.title}</h4>
                              {task.description && (
                                <p className="text-sm text-slate-600 mb-3">{task.description}</p>
                              )}
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge className={getStatusColor(task.status)}>
                                  {task.status === 'done'
                                    ? 'Completada'
                                    : task.status === 'in_progress'
                                    ? 'En Progreso'
                                    : task.status === 'review'
                                    ? 'En Revisión'
                                    : 'Por Hacer'}
                                </Badge>
                                {task.tags.map((tag) => (
                                  <Badge key={tag} variant="outline" className="text-xs">
                                    {tag}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                            {task.assigned_to_name && (
                              <div className="flex items-center space-x-2 ml-4">
                                <Avatar className="w-8 h-8">
                                  <AvatarImage src={task.assigned_to_avatar} />
                                  <AvatarFallback className="text-xs">
                                    {task.assigned_to_name.charAt(0)}
                                  </AvatarFallback>
                                </Avatar>
                                <span className="text-sm text-slate-600">{task.assigned_to_name}</span>
                              </div>
                            )}
                          </div>
                          {isPast && task.status !== 'done' && (
                            <div className="mt-3 text-sm text-rose-600 font-medium">
                              ⚠️ Tarea vencida
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default TimelineView;