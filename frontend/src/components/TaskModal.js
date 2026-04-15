import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Badge } from './ui/badge';
import { Separator } from './ui/separator';
import { Calendar, User, Flag, Tag, Paperclip, ChatCircle, Trash, X } from '@phosphor-icons/react';
import axios from 'axios';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

const TaskModal = ({ open, onClose, task, users, projectId, onTaskCreated, onTaskUpdated, onTaskDeleted }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('todo');
  const [priority, setPriority] = useState('medium');
  const [assignedTo, setAssignedTo] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [comments, setComments] = useState([]);
  const [commentInput, setCommentInput] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [loading, setLoading] = useState(false);
  const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setDescription(task.description || '');
      setStatus(task.status);
      setPriority(task.priority);
      setAssignedTo(task.assigned_to || '');
      setDueDate(task.due_date || '');
      setTags(task.tags || []);
      setAttachments(task.attachments || []);
      loadComments();
    } else {
      resetForm();
    }
  }, [task, open]);

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setStatus('todo');
    setPriority('medium');
    setAssignedTo('');
    setDueDate('');
    setTags([]);
    setTagInput('');
    setComments([]);
    setCommentInput('');
    setAttachments([]);
  };

  const loadComments = async () => {
    if (!task) return;
    try {
      const { data } = await axios.get(`${API}/comments/${task.id}`, { withCredentials: true });
      setComments(data);
    } catch (error) {
      console.error('Error loading comments:', error);
    }
  };

  const handleAddTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags([...tags, tagInput.trim()]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove) => {
    setTags(tags.filter((tag) => tag !== tagToRemove));
  };

  const handleAddComment = async () => {
    if (!commentInput.trim() || !task) return;
    try {
      const { data } = await axios.post(
        `${API}/comments`,
        { task_id: task.id, content: commentInput },
        { withCredentials: true }
      );
      setComments([...comments, data]);
      setCommentInput('');
      toast.success('Comentario agregado');
    } catch (error) {
      toast.error('Error al agregar comentario');
    }
  };

  const handleFileUpload = async (e) => {
    if (!task) {
      toast.error('Primero guarda la tarea');
      return;
    }
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      const { data } = await axios.post(`${API}/tasks/${task.id}/upload`, formData, {
        withCredentials: true,
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setAttachments([...attachments, data]);
      toast.success('Archivo adjuntado');
    } catch (error) {
      toast.error('Error al subir archivo');
    }
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      toast.error('El título es requerido');
      return;
    }

    if (!projectId && !task) {
      toast.error('Selecciona un proyecto');
      return;
    }

    setLoading(true);
    try {
      if (task) {
        const { data } = await axios.patch(
          `${API}/tasks/${task.id}`,
          { title, description, status, priority, assigned_to: (assignedTo && assignedTo !== 'none') ? assignedTo : null, due_date: dueDate || null, tags },
          { withCredentials: true }
        );
        toast.success('Tarea actualizada');
        onTaskUpdated(data);
      } else {
        const { data } = await axios.post(
          `${API}/tasks`,
          {
            title,
            description,
            project_id: projectId,
            status,
            priority,
            assigned_to: (assignedTo && assignedTo !== 'none') ? assignedTo : null,
            due_date: dueDate || null,
            tags,
          },
          { withCredentials: true }
        );
        toast.success('Tarea creada');
        onTaskCreated(data);
      }
      onClose();
    } catch (error) {
      toast.error('Error al guardar la tarea');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!task || !window.confirm('¿Estás seguro de eliminar esta tarea?')) return;
    try {
      await axios.delete(`${API}/tasks/${task.id}`, { withCredentials: true });
      toast.success('Tarea eliminada');
      onTaskDeleted(task.id);
      onClose();
    } catch (error) {
      toast.error('Error al eliminar la tarea');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto" data-testid="task-modal">
        <DialogHeader>
          <DialogTitle>{task ? 'Editar Tarea' : 'Nueva Tarea'}</DialogTitle>
          <p className="text-sm text-slate-500">Completa los campos para {task ? 'actualizar' : 'crear'} la tarea</p>
        </DialogHeader>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Título</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Título de la tarea"
                data-testid="task-title-input"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Descripción</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe la tarea..."
                rows={4}
                data-testid="task-description-input"
              />
            </div>

            {task && (
              <>
                <Separator />
                <div className="space-y-3">
                  <Label className="flex items-center space-x-2">
                    <ChatCircle size={18} />
                    <span>Comentarios</span>
                  </Label>
                  <div className="space-y-3 max-h-48 overflow-y-auto" data-testid="comments-section">
                    {comments.map((comment) => (
                      <div key={comment.id} className="flex space-x-3 p-3 bg-slate-50 rounded-lg">
                        <Avatar className="w-8 h-8">
                          <AvatarImage src={comment.user_avatar} />
                          <AvatarFallback>{comment.user_name.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-slate-900">{comment.user_name}</p>
                          <p className="text-sm text-slate-600 mt-1">{comment.content}</p>
                          <p className="text-xs text-slate-400 mt-1">
                            {format(new Date(comment.created_at), "d 'de' MMMM, HH:mm", { locale: es })}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="flex space-x-2">
                    <Input
                      value={commentInput}
                      onChange={(e) => setCommentInput(e.target.value)}
                      placeholder="Escribe un comentario..."
                      onKeyPress={(e) => e.key === 'Enter' && handleAddComment()}
                      data-testid="comment-input"
                    />
                    <Button onClick={handleAddComment} size="sm" data-testid="add-comment-button">
                      Enviar
                    </Button>
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="status">Estado</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger id="status" data-testid="task-status-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todo">Por Hacer</SelectItem>
                  <SelectItem value="in_progress">En Progreso</SelectItem>
                  <SelectItem value="review">En Revisión</SelectItem>
                  <SelectItem value="done">Completada</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="priority">Prioridad</Label>
              <Select value={priority} onValueChange={setPriority}>
                <SelectTrigger id="priority" data-testid="task-priority-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Baja</SelectItem>
                  <SelectItem value="medium">Media</SelectItem>
                  <SelectItem value="high">Alta</SelectItem>
                  <SelectItem value="urgent">Urgente</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="assigned-to">Asignado a</Label>
              <Select value={assignedTo} onValueChange={setAssignedTo}>
                <SelectTrigger id="assigned-to" data-testid="task-assignee-select">
                  <SelectValue placeholder="Seleccionar usuario" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Sin asignar</SelectItem>
                  {users.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="due-date">Fecha Límite</Label>
              <Input
                id="due-date"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                data-testid="task-duedate-input"
              />
            </div>

            <div className="space-y-2">
              <Label>Etiquetas</Label>
              <div className="flex flex-wrap gap-2 mb-2">
                {tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="flex items-center space-x-1">
                    <span>{tag}</span>
                    <button onClick={() => handleRemoveTag(tag)} className="ml-1">
                      <X size={12} />
                    </button>
                  </Badge>
                ))}
              </div>
              <div className="flex space-x-2">
                <Input
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  placeholder="Nueva etiqueta"
                  onKeyPress={(e) => e.key === 'Enter' && handleAddTag()}
                  data-testid="tag-input"
                />
                <Button onClick={handleAddTag} size="sm" variant="outline" data-testid="add-tag-button">
                  Agregar
                </Button>
              </div>
            </div>

            {task && (
              <div className="space-y-2">
                <Label>Archivos Adjuntos</Label>
                <div className="space-y-2">
                  {attachments.map((file) => (
                    <div key={file.id} className="flex items-center justify-between p-2 bg-slate-50 rounded text-sm">
                      <div className="flex items-center space-x-2">
                        <Paperclip size={16} />
                        <span className="truncate">{file.filename}</span>
                      </div>
                    </div>
                  ))}
                </div>
                <Button variant="outline" size="sm" className="w-full" onClick={() => document.getElementById('file-upload').click()} data-testid="upload-file-button">
                  <Paperclip size={16} className="mr-2" />
                  Adjuntar Archivo
                </Button>
                <input
                  id="file-upload"
                  type="file"
                  onChange={handleFileUpload}
                  className="hidden"
                  data-testid="file-upload-input"
                />
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-between pt-4">
          <div>
            {task && (
              <Button variant="destructive" onClick={handleDelete} data-testid="delete-task-button">
                <Trash size={18} className="mr-2" />
                Eliminar
              </Button>
            )}
          </div>
          <div className="flex space-x-2">
            <Button variant="outline" onClick={onClose} data-testid="cancel-task-button">
              Cancelar
            </Button>
            <Button onClick={handleSubmit} disabled={loading} className="bg-rose-500 hover:bg-rose-600" data-testid="save-task-button">
              {loading ? 'Guardando...' : task ? 'Actualizar' : 'Crear Tarea'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default TaskModal;