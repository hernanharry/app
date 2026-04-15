import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Button } from './ui/button';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { Kanban, House, ListChecks, FolderOpen, Users, SignOut, Plus } from '@phosphor-icons/react';
import axios from 'axios';
import { toast } from 'sonner';

const Sidebar = ({ user, projects, selectedProject, onProjectSelect, onProjectCreated }) => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [showNewProject, setShowNewProject] = useState(false);
  const [projectName, setProjectName] = useState('');
  const [projectDescription, setProjectDescription] = useState('');
  const [projectColor, setProjectColor] = useState('#ef4444');
  const [loading, setLoading] = useState(false);
  const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

  const colors = [
    { name: 'Rojo', value: '#ef4444' },
    { name: 'Naranja', value: '#f97316' },
    { name: 'Amarillo', value: '#eab308' },
    { name: 'Verde', value: '#22c55e' },
    { name: 'Azul', value: '#3b82f6' },
    { name: 'Morado', value: '#a855f7' },
    { name: 'Rosa', value: '#ec4899' },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleCreateProject = async () => {
    if (!projectName.trim()) {
      toast.error('El nombre del proyecto es requerido');
      return;
    }

    setLoading(true);
    try {
      const { data } = await axios.post(
        `${API}/projects`,
        {
          name: projectName,
          description: projectDescription,
          color: projectColor,
        },
        { withCredentials: true }
      );
      toast.success('Proyecto creado exitosamente');
      onProjectCreated(data);
      setShowNewProject(false);
      setProjectName('');
      setProjectDescription('');
      setProjectColor('#ef4444');
    } catch (error) {
      toast.error('Error al crear el proyecto');
    } finally {
      setLoading(false);
    }
  };

  return (
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col" data-testid="sidebar">
      <div className="p-6 border-b border-slate-200">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-rose-500 rounded-lg flex items-center justify-center" data-testid="sidebar-logo">
            <Kanban size={24} weight="duotone" className="text-white" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-slate-900">CRM Asana</h1>
            <p className="text-xs text-slate-500">Panel de Control</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        <button
          onClick={() => onProjectSelect(null)}
          className={`w-full flex items-center space-x-3 px-3 py-2 rounded-md transition-colors ${
            selectedProject === null
              ? 'bg-rose-50 text-rose-600'
              : 'text-slate-700 hover:bg-slate-50'
          }`}
          data-testid="sidebar-home"
        >
          <House size={20} weight="duotone" />
          <span className="text-sm font-medium">Inicio</span>
        </button>

        <div className="pt-6 pb-2">
          <div className="flex items-center justify-between px-3 mb-2">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wide">Proyectos</span>
            <Dialog open={showNewProject} onOpenChange={setShowNewProject}>
              <DialogTrigger asChild>
                <button
                  className="text-slate-400 hover:text-rose-500 transition-colors"
                  data-testid="new-project-button"
                >
                  <Plus size={16} weight="bold" />
                </button>
              </DialogTrigger>
              <DialogContent data-testid="new-project-dialog">
                <DialogHeader>
                  <DialogTitle>Crear Nuevo Proyecto</DialogTitle>
                  <DialogDescription>Agrega un nuevo proyecto para organizar tus tareas</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="project-name">Nombre del Proyecto</Label>
                    <Input
                      id="project-name"
                      placeholder="Ej: Lanzamiento de Producto"
                      value={projectName}
                      onChange={(e) => setProjectName(e.target.value)}
                      data-testid="project-name-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="project-description">Descripción</Label>
                    <Textarea
                      id="project-description"
                      placeholder="Describe el proyecto..."
                      value={projectDescription}
                      onChange={(e) => setProjectDescription(e.target.value)}
                      rows={3}
                      data-testid="project-description-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Color</Label>
                    <div className="flex space-x-2">
                      {colors.map((color) => (
                        <button
                          key={color.value}
                          onClick={() => setProjectColor(color.value)}
                          className={`w-8 h-8 rounded-full transition-transform ${
                            projectColor === color.value ? 'ring-2 ring-offset-2 ring-slate-400 scale-110' : ''
                          }`}
                          style={{ backgroundColor: color.value }}
                          title={color.name}
                          data-testid={`project-color-${color.name.toLowerCase()}`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => setShowNewProject(false)}
                    data-testid="cancel-project-button"
                  >
                    Cancelar
                  </Button>
                  <Button
                    onClick={handleCreateProject}
                    disabled={loading}
                    className="bg-rose-500 hover:bg-rose-600"
                    data-testid="create-project-button"
                  >
                    {loading ? 'Creando...' : 'Crear Proyecto'}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          <div className="space-y-1">
            {projects.map((project) => (
              <button
                key={project.id}
                onClick={() => onProjectSelect(project.id)}
                className={`w-full flex items-center space-x-3 px-3 py-2 rounded-md transition-colors ${
                  selectedProject === project.id
                    ? 'bg-rose-50 text-rose-600'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
                data-testid={`project-item-${project.id}`}
              >
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: project.color }}
                />
                <span className="text-sm font-medium truncate flex-1 text-left">{project.name}</span>
              </button>
            ))}
          </div>
        </div>
      </nav>

      <div className="p-4 border-t border-slate-200">
        <Popover>
          <PopoverTrigger asChild>
            <button
              className="w-full flex items-center space-x-3 px-3 py-2 rounded-md hover:bg-slate-50 transition-colors"
              data-testid="user-profile-button"
            >
              <Avatar className="w-8 h-8">
                <AvatarImage src={user?.avatar} />
                <AvatarFallback className="bg-rose-100 text-rose-600">
                  {user?.name?.charAt(0) || 'U'}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 text-left">
                <p className="text-sm font-medium text-slate-900">{user?.name}</p>
                <p className="text-xs text-slate-500">{user?.email}</p>
              </div>
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-64" align="end" data-testid="user-profile-popover">
            <div className="space-y-4">
              <div className="space-y-2">
                <h4 className="font-medium text-sm text-slate-900">Perfil de Usuario</h4>
                <div className="flex items-center space-x-3">
                  <Avatar className="w-12 h-12">
                    <AvatarImage src={user?.avatar} />
                    <AvatarFallback className="bg-rose-100 text-rose-600 text-lg">
                      {user?.name?.charAt(0) || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium text-slate-900">{user?.name}</p>
                    <p className="text-sm text-slate-500">{user?.role}</p>
                  </div>
                </div>
              </div>
              <Button
                variant="outline"
                className="w-full justify-start text-red-600 hover:bg-red-50 hover:text-red-700"
                onClick={handleLogout}
                data-testid="logout-button"
              >
                <SignOut size={18} className="mr-2" />
                Cerrar Sesión
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </aside>
  );
};

export default Sidebar;