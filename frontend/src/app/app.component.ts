import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClientModule } from '@angular/common/http';
import { TaskService } from './services/task.service';
import { Task } from './models/task.model';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule, HttpClientModule],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent {
  newTask: Partial<Task> = {
    title: '',
    description: '',
    completed: false
  };

  constructor(public taskService: TaskService) {}

  async addTask(): Promise<void> {
    if (!this.newTask.title?.trim()) {
      return;
    }

    try {
      await this.taskService.createTask(this.newTask);
      // Reset form
      this.newTask = {
        title: '',
        description: '',
        completed: false
      };
    } catch (error) {
      console.error('Failed to add task:', error);
    }
  }

  async toggleTask(task: Task): Promise<void> {
    try {
      await this.taskService.toggleTaskCompletion(task);
    } catch (error) {
      console.error('Failed to toggle task:', error);
    }
  }

  async deleteTask(id: number): Promise<void> {
    if (confirm('Are you sure you want to delete this task?')) {
      try {
        await this.taskService.deleteTask(id);
      } catch (error) {
        console.error('Failed to delete task:', error);
      }
    }
  }

  formatDate(dateString: string | undefined): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
}
