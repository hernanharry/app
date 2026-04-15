import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { CheckCircle, Clock, ListChecks, Flag } from '@phosphor-icons/react';

const DashboardView = ({ stats, tasks, projects }) => {
  if (!stats) return null;

  const statusData = [
    { name: 'Por Hacer', value: stats.todo, color: '#94a3b8' },
    { name: 'En Progreso', value: stats.in_progress, color: '#3b82f6' },
    { name: 'Completadas', value: stats.completed_tasks, color: '#22c55e' },
  ];

  const priorityData = [
    { name: 'Urgente', value: stats.priority_breakdown.urgent, fill: '#ef4444' },
    { name: 'Alta', value: stats.priority_breakdown.high, fill: '#f97316' },
    { name: 'Media', value: stats.priority_breakdown.medium, fill: '#eab308' },
    { name: 'Baja', value: stats.priority_breakdown.low, fill: '#22c55e' },
  ];

  const recentTasks = tasks.slice(0, 5);

  return (
    <div className="space-y-6" data-testid="dashboard-view">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card data-testid="stat-projects">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">Total Proyectos</CardTitle>
            <div className="w-10 h-10 rounded-lg bg-rose-100 flex items-center justify-center">
              <ListChecks size={20} className="text-rose-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold text-slate-900">{stats.total_projects}</div>
            <p className="text-xs text-slate-500 mt-1">Proyectos activos</p>
          </CardContent>
        </Card>

        <Card data-testid="stat-tasks">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">Total Tareas</CardTitle>
            <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
              <CheckCircle size={20} className="text-blue-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold text-slate-900">{stats.total_tasks}</div>
            <p className="text-xs text-slate-500 mt-1">{stats.completion_rate}% completadas</p>
          </CardContent>
        </Card>

        <Card data-testid="stat-my-tasks">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">Mis Tareas</CardTitle>
            <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
              <Clock size={20} className="text-amber-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold text-slate-900">{stats.my_tasks}</div>
            <p className="text-xs text-slate-500 mt-1">{stats.my_pending} pendientes</p>
          </CardContent>
        </Card>

        <Card data-testid="stat-completion">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">Tasa Completitud</CardTitle>
            <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center">
              <Flag size={20} className="text-emerald-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold text-slate-900">{stats.completion_rate}%</div>
            <p className="text-xs text-slate-500 mt-1">{stats.completed_tasks} de {stats.total_tasks}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card data-testid="chart-status">
          <CardHeader>
            <CardTitle>Estado de Tareas</CardTitle>
            <CardDescription>Distribución por estado</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={statusData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 12 }} />
                <YAxis tick={{ fill: '#64748b', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'white',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                  }}
                />
                <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                  {statusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card data-testid="chart-priority">
          <CardHeader>
            <CardTitle>Prioridad de Tareas</CardTitle>
            <CardDescription>Distribución por prioridad</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={priorityData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {priorityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card data-testid="recent-tasks">
        <CardHeader>
          <CardTitle>Tareas Recientes</CardTitle>
          <CardDescription>Últimas tareas creadas</CardDescription>
        </CardHeader>
        <CardContent>
          {recentTasks.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-8">No hay tareas aún</p>
          ) : (
            <div className="space-y-3">
              {recentTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center justify-between p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors"
                  data-testid={`recent-task-${task.id}`}
                >
                  <div className="flex-1">
                    <h4 className="text-sm font-medium text-slate-900">{task.title}</h4>
                    <p className="text-xs text-slate-500 mt-1">{task.project_name}</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span
                      className={`px-2 py-1 text-xs font-medium rounded-md ${
                        task.status === 'done'
                          ? 'bg-emerald-100 text-emerald-700'
                          : task.status === 'in_progress'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {task.status === 'done'
                        ? 'Completada'
                        : task.status === 'in_progress'
                        ? 'En Progreso'
                        : task.status === 'review'
                        ? 'En Revisión'
                        : 'Por Hacer'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default DashboardView;