import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import Sidebar from '../components/Sidebar';
import DashboardView from '../components/DashboardView';
import KanbanView from '../components/KanbanView';
import ListView from '../components/ListView';
import TimelineView from '../components/TimelineView';
import axios from 'axios';
import { toast } from 'sonner';

const Dashboard = () => {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeView, setActiveView] = useState('dashboard');
  const [selectedProject, setSelectedProject] = useState(null);
  const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [projectsRes, tasksRes, usersRes, statsRes] = await Promise.all([
        axios.get(`${API}/projects`, { withCredentials: true }),
        axios.get(`${API}/tasks`, { withCredentials: true }),
        axios.get(`${API}/users`, { withCredentials: true }),
        axios.get(`${API}/dashboard/stats`, { withCredentials: true }),
      ]);
      
      setProjects(projectsRes.data);
      setTasks(tasksRes.data);
      setUsers(usersRes.data);
      setStats(statsRes.data);
      
      if (projectsRes.data.length > 0 && !selectedProject) {
        setSelectedProject(projectsRes.data[0].id);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Error al cargar los datos');
    } finally {
      setLoading(false);
    }
  };

  const handleProjectCreated = (newProject) => {
    setProjects([...projects, newProject]);
    setSelectedProject(newProject.id);
    fetchData();
  };

  const handleTaskCreated = (newTask) => {
    setTasks([...tasks, newTask]);
    fetchData();
  };

  const handleTaskUpdated = (updatedTask) => {
    setTasks(tasks.map(t => t.id === updatedTask.id ? updatedTask : t));
    fetchData();
  };

  const handleTaskDeleted = (taskId) => {
    setTasks(tasks.filter(t => t.id !== taskId));
    fetchData();
  };

  const filteredTasks = selectedProject
    ? tasks.filter(t => t.project_id === selectedProject)
    : tasks;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-rose-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-slate-600">Cargando dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-50" data-testid="dashboard-container">
      <Sidebar
        user={user}
        projects={projects}
        selectedProject={selectedProject}
        onProjectSelect={setSelectedProject}
        onProjectCreated={handleProjectCreated}
      />
      
      <div className="flex-1 flex flex-col">
        <header className="h-16 sticky top-0 bg-white/70 backdrop-blur-md z-50 border-b border-slate-200 flex items-center px-6" data-testid="dashboard-header">
          <div className="flex-1">
            <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">
              {projects.find(p => p.id === selectedProject)?.name || 'Todos los Proyectos'}
            </h2>
          </div>
        </header>
        
        <main className="flex-1 p-6 overflow-auto">
          <Tabs value={activeView} onValueChange={setActiveView} className="w-full">
            <TabsList className="bg-slate-100/80 p-1 rounded-lg mb-6" data-testid="view-tabs">
              <TabsTrigger
                value="dashboard"
                className="data-[state=active]:bg-white data-[state=active]:shadow-sm"
                data-testid="dashboard-tab"
              >
                Dashboard
              </TabsTrigger>
              <TabsTrigger
                value="kanban"
                className="data-[state=active]:bg-white data-[state=active]:shadow-sm"
                data-testid="kanban-tab"
              >
                Tablero
              </TabsTrigger>
              <TabsTrigger
                value="list"
                className="data-[state=active]:bg-white data-[state=active]:shadow-sm"
                data-testid="list-tab"
              >
                Lista
              </TabsTrigger>
              <TabsTrigger
                value="timeline"
                className="data-[state=active]:bg-white data-[state=active]:shadow-sm"
                data-testid="timeline-tab"
              >
                Timeline
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="dashboard" className="mt-0">
              <DashboardView stats={stats} tasks={filteredTasks} projects={projects} />
            </TabsContent>
            
            <TabsContent value="kanban" className="mt-0">
              <KanbanView
                tasks={filteredTasks}
                users={users}
                selectedProject={selectedProject}
                onTaskCreated={handleTaskCreated}
                onTaskUpdated={handleTaskUpdated}
                onTaskDeleted={handleTaskDeleted}
              />
            </TabsContent>
            
            <TabsContent value="list" className="mt-0">
              <ListView
                tasks={filteredTasks}
                users={users}
                selectedProject={selectedProject}
                onTaskCreated={handleTaskCreated}
                onTaskUpdated={handleTaskUpdated}
                onTaskDeleted={handleTaskDeleted}
              />
            </TabsContent>
            
            <TabsContent value="timeline" className="mt-0">
              <TimelineView tasks={filteredTasks} projects={projects} />
            </TabsContent>
          </Tabs>
        </main>
      </div>
    </div>
  );
};

export default Dashboard;