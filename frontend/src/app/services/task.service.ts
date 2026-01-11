import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Task } from '../models/task.model';
import { firstValueFrom } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class TaskService {
  private apiUrl = 'http://localhost:8080/api/tasks';

  //SIGNAL: Writable signal for tasks array
  //This is the reactive state that will automatically update the UI
  private tasksSignal = signal<Task[]>([]);
  //SIGNAL: Writable signal for loading state
  private loadingSignal = signal<boolean>(false);
  //
  private errorSignal = signal<string | null>(null);

  //COMPUTED SIGNAL: Automatically recalculates when tasksSignal changes
  //These are derived states that update automatically
  public tasks = this.tasksSignal.asReadonly();
  public loading = this.loadingSignal.asReadonly();
  public error = this.errorSignal.asReadonly();

  //COMPUTED SIGNALS: Derived values from tasks
  public totalTasks = computed(() => this.tasksSignal().length);

  public completedTasks = computed(() =>
      this.tasksSignal().filter(task => task.completed).length
  );

  public pendingTasks = computed(() =>
      this.tasksSignal().filter(task => !task.completed).length
  );

  public completionPercentage = computed(() => {
    const total = this.totalTasks();
    return total === 0 ? 0 : Math.round((this.completedTasks() / total) * 100);
  });

  constructor(private http: HttpClient) {
    this.loadTasks();
  }

  async loadTasks(): Promise<void> {
    try {
      this.loadingSignal.set(true);
      this.errorSignal.set(null);

      const tasks = await firstValueFrom(
          this.http.get<Task[]>(this.apiUrl)
      );

      this.tasksSignal.set(tasks);
    } catch (error) {
      this.errorSignal.set('Failed to load tasks');
      console.error('Error loading tasks:', error);
    } finally {
      this.loadingSignal.set(false);
    }
  }

  async createTask(task: Partial<Task>): Promise<void> {
    try {
      this.loadingSignal.set(true);
      this.errorSignal.set(null);

      const newTask = await firstValueFrom(
          this.http.post<Task>(this.apiUrl, task)
      );

      this.tasksSignal.update(tasks => [...tasks, newTask]);
    } catch (error) {
      this.errorSignal.set('Failed to create task');
      console.error('Error creating task:', error);
      throw error;
    } finally {
      this.loadingSignal.set(false);
    }
  }

  async updateTask(id: number, task: Partial<Task>): Promise<void> {
    try {
      this.loadingSignal.set(true);
      this.errorSignal.set(null);

      const updatedTask = await firstValueFrom(
          this.http.put<Task>(`${this.apiUrl}/${id}`, task)
      );

      this.tasksSignal.update(tasks =>
          tasks.map(t => t.id === id ? updatedTask : t)
      );
    } catch (error) {
      this.errorSignal.set('Failed to update task');
      console.error('Error updating task:', error);
      throw error;
    } finally {
      this.loadingSignal.set(false);
    }
  }

  async toggleTaskCompletion(task: Task): Promise<void> {
    await this.updateTask(task.id!, {
      ...task,
      completed: !task.completed
    });
  }

  async deleteTask(id: number): Promise<void> {
    try {
      this.loadingSignal.set(true);
      this.errorSignal.set(null);

      await firstValueFrom(
          this.http.delete(`${this.apiUrl}/${id}`)
      );

      this.tasksSignal.update(tasks =>
          tasks.filter(t => t.id !== id)
      );
    } catch (error) {
      this.errorSignal.set('Failed to delete task');
      console.error('Error deleting task:', error);
      throw error;
    } finally {
      this.loadingSignal.set(false);
    }
  }
}
