# Task Manager - Angular Signals + Quarkus Demo

A demonstration of Angular Signals with a Quarkus backend.

## What This App Demonstrates

### Angular Signals - The Key Concept

This app showcases Angular's new Signals API, which provides fine-grained reactivity without the complexity of RxJS subscriptions in templates.

#### Key Signal Concepts Shown:

1. **Writable Signals** - Mutable reactive state
2. **Computed Signals** - Derived values that auto-update
3. **Signal Updates** - How to modify signal values
4. **Template Integration** - Using signals in templates with `()`

## Understanding Signals by Example

### In the Service (task.service.ts)

```typescript
// 1. WRITABLE SIGNAL - Creates reactive state
private tasksSignal = signal<Task[]>([]);

// 2. READONLY ACCESS - Expose as readonly to components
public tasks = this.tasksSignal.asReadonly();

// 3. COMPUTED SIGNAL - Automatically recalculates
public totalTasks = computed(() => this.tasksSignal().length);

public completedTasks = computed(() => 
  this.tasksSignal().filter(task => task.completed).length
);

// 4. UPDATING SIGNALS
// Using .set() to replace entire value
this.tasksSignal.set(tasks);

// Using .update() to modify based on current value
this.tasksSignal.update(tasks => [...tasks, newTask]);

this.tasksSignal.update(tasks => 
  tasks.filter(t => t.id !== id)
);
```

### In the Component Template

```html
<!-- Reading signals with () -->
<div>Total: {{ taskService.totalTasks() }}</div>
<div>Completed: {{ taskService.completedTasks() }}</div>
<div>Progress: {{ taskService.completionPercentage() }}%</div>

<!-- When any task changes, all these update automatically -->
```

## Why Signals Are Powerful

### Before Signals (Old Way with RxJS)

```typescript
// Component
tasks$: Observable<Task[]>;
totalTasks$: Observable<number>;

constructor(private service: TaskService) {
  this.tasks$ = this.service.tasks$;
  this.totalTasks$ = this.tasks$.pipe(
    map(tasks => tasks.length)
  );
}

// Template
{{ totalTasks$ | async }}
```

### With Signals (New Way)

```typescript
// Service has the signal
public tasks = signal<Task[]>([]);
public totalTasks = computed(() => this.tasks().length);

// Template - Just call it
{{ taskService.totalTasks() }}
```

### Benefits:

- No subscriptions to manage - No memory leaks
- Automatic cleanup - Signals clean themselves up
- Fine-grained reactivity - Only affected parts re-render
- Simpler syntax - Just call `signal()` instead of `| async`
- Better performance - More efficient change detection
- Type-safe - Full TypeScript support

## Architecture

### Backend (Quarkus)

```
backend/
├── src/main/java/com/example/task/
│   ├── Task.java           # JPA Entity with Panache
│   └── TaskResource.java   # REST API endpoints
└── src/main/resources/
    └── application.properties
```

**Key Features:**
- RESTful API with JAX-RS
- Hibernate ORM with Panache (simplified JPA)
- H2 in-memory database
- CORS enabled for Angular
- OpenAPI/Swagger documentation

### Frontend (Angular 17+)

```
frontend/src/app/
├── models/
│   └── task.model.ts       # TypeScript interfaces
├── services/
│   └── task.service.ts     # Signals implementation
└── app.component.ts        # Main UI component
```

**Key Features:**
- Standalone components (no NgModule)
- Angular Signals for state management
- Reactive UI updates
- Real-time statistics

## How Signals Work in This App

### 1. Creating Tasks

```typescript
// In task.service.ts
async createTask(task: Partial<Task>): Promise<void> {
  const newTask = await this.http.post<Task>(this.apiUrl, task);
  
  // Signal Update - Add to array
  this.tasksSignal.update(tasks => [...tasks, newTask]);
  
  // All computed signals recalculate automatically:
  // - totalTasks()
  // - completedTasks()
  // - pendingTasks()
  // - completionPercentage()
  // UI updates automatically
}
```

### 2. Toggling Completion

```typescript
async toggleTaskCompletion(task: Task): Promise<void> {
  const updatedTask = await this.http.put(`${this.apiUrl}/${task.id}`, {
    ...task,
    completed: !task.completed
  });
  
  // Signal Update - Replace task in array
  this.tasksSignal.update(tasks => 
    tasks.map(t => t.id === task.id ? updatedTask : t)
  );
  
  // Stats automatically update:
  // If task was completed, completedTasks() increases
  // If task was uncompleted, pendingTasks() increases
  // completionPercentage() recalculates
}
```

### 3. Deleting Tasks

```typescript
async deleteTask(id: number): Promise<void> {
  await this.http.delete(`${this.apiUrl}/${id}`);
  
  // Signal Update - Remove from array
  this.tasksSignal.update(tasks => 
    tasks.filter(t => t.id !== id)
  );
  
  // All stats recalculate automatically
}
```

## Signal Benefits Demonstrated

### 1. Automatic Derived State

```typescript
// Define once, updates automatically
public completionPercentage = computed(() => {
  const total = this.totalTasks();
  return total === 0 ? 0 : Math.round((this.completedTasks() / total) * 100);
});
```

### 2. No Manual Subscriptions

```typescript
// OLD WAY - Manual subscription management
ngOnInit() {
  this.subscription = this.service.tasks$.subscribe(tasks => {
    this.tasks = tasks;
  });
}

ngOnDestroy() {
  this.subscription.unsubscribe(); // Don't forget!
}

// NEW WAY - Just use the signal
tasks = taskService.tasks();
// No subscription, no cleanup, no memory leaks
```

### 3. Composable Computed Values

```typescript
// Computed signals can depend on other computed signals
public totalTasks = computed(() => this.tasksSignal().length);

public completedTasks = computed(() => 
  this.tasksSignal().filter(task => task.completed).length
);

// This depends on completedTasks() and totalTasks()
public completionPercentage = computed(() => {
  const total = this.totalTasks();
  const completed = this.completedTasks();
  return total === 0 ? 0 : (completed / total) * 100;
});
```

## Running the Application

### Prerequisites

- Java 17+
- Maven 3.8+
- Node.js 18+
- npm or yarn

### Backend (Quarkus)

```bash
cd backend

# Development mode with hot reload
./mvnw quarkus:dev

# Or on Windows
mvnw.cmd quarkus:dev

# Runs on: http://localhost:8080
# Swagger UI: http://localhost:8080/q/swagger-ui
```

### Frontend (Angular)

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm start

# Runs on: http://localhost:4200
```

## API Endpoints

### Tasks

- `GET /api/tasks` - Get all tasks
- `GET /api/tasks/{id}` - Get task by ID
- `POST /api/tasks` - Create new task
- `PUT /api/tasks/{id}` - Update task
- `DELETE /api/tasks/{id}` - Delete task
- `GET /api/tasks/stats` - Get task statistics

## Learning Points

### When to Use Signals vs RxJS

**Use Signals for:**
- Component state management
- Derived/computed values
- Simple reactive updates
- Template bindings
- Local component logic

**Use RxJS for:**
- HTTP requests
- Complex async operations
- Event streams
- Time-based operations (debounce, throttle)
- Complex data transformations

**Best Practice:** Use RxJS for data fetching, convert to Signals for state management.

```typescript
// This app demonstrates this approach
async loadTasks() {
  // RxJS for HTTP request
  const tasks = await firstValueFrom(
    this.http.get<Task[]>(this.apiUrl)
  );
  
  // Signal for state management
  this.tasksSignal.set(tasks);
}
```

## Key Takeaways

1. **Signals simplify reactive programming** - Less boilerplate than RxJS
2. **Computed signals are powerful** - Automatic dependency tracking
3. **No subscription management** - Memory leaks are eliminated
4. **Performance benefits** - Fine-grained change detection
5. **Type-safe** - Full TypeScript support out of the box
6. **Interoperability** - Works well with RxJS when needed

## Testing the App

1. Start the backend - Make sure Quarkus is running
2. Start the frontend - Open http://localhost:4200
3. Create tasks - Watch the stats update automatically
4. Toggle completion - See the percentage change in real-time
5. Delete tasks - Observe instant UI updates

Every action updates one signal, and all dependent computed signals and UI elements update automatically.

## Resources

- [Angular Signals Documentation](https://angular.dev/guide/signals)
- [Quarkus Documentation](https://quarkus.io/guides/)
- [Angular Standalone Components](https://angular.dev/guide/components/importing)

## Conclusion

This application demonstrates how Angular Signals provide a simpler, more efficient way to manage reactive state compared to traditional RxJS observables. Combined with Quarkus's fast startup time and developer-friendly features, you get a modern, reactive full-stack application that's easy to understand and maintain.