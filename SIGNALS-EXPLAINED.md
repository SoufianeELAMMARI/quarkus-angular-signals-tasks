# Angular Signals Flow - Visual Guide

## Signal Data Flow in Task Manager

```
┌─────────────────────────────────────────────────────────────────┐
│                     USER ACTIONS                                 │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ (Create, Update, Delete)
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                   QUARKUS BACKEND                                │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐         │
│  │   GET /tasks │  │  POST /tasks  │  │ DELETE /tasks │        │
│  └──────────────┘  └──────────────┘  └──────────────┘         │
│           │                │                  │                  │
│           └────────────────┴──────────────────┘                 │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ HTTP Response
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                   ANGULAR SERVICE                                │
│                   (task.service.ts)                              │
│                                                                   │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │  PRIMARY SIGNAL                                            │ │
│  │  private tasksSignal = signal<Task[]>([]);                 │ │
│  │                                                             │ │
│  │  Methods update this signal:                               │ │
│  │  • tasksSignal.set([...])      ← Replace entire array     │ │
│  │  • tasksSignal.update(fn)       ← Modify based on current │ │
│  └───────────────────────────────────────────────────────────┘ │
│                              │                                   │
│                              │ Automatically triggers            │
│                              ▼                                   │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │  COMPUTED SIGNALS (Auto-recalculate)                       │ │
│  │                                                             │ │
│  │  totalTasks = computed(() =>                               │ │
│  │    this.tasksSignal().length                               │ │
│  │  )                                                          │ │
│  │                                                             │ │
│  │  completedTasks = computed(() =>                           │ │
│  │    this.tasksSignal().filter(t => t.completed).length      │ │
│  │  )                                                          │ │
│  │                                                             │ │
│  │  pendingTasks = computed(() =>                             │ │
│  │    this.tasksSignal().filter(t => !t.completed).length     │ │
│  │  )                                                          │ │
│  │                                                             │ │
│  │  completionPercentage = computed(() =>                     │ │
│  │    (this.completedTasks() / this.totalTasks()) * 100       │ │
│  │  )                                                          │ │
│  └───────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ Values exposed to component
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                   ANGULAR COMPONENT                              │
│                   (app.component.ts)                             │
│                                                                   │
│  Template reads signals with ():                                 │
│  • {{ taskService.totalTasks() }}                               │
│  • {{ taskService.completedTasks() }}                           │
│  • {{ taskService.completionPercentage() }}%                    │
│                                                                   │
│  @for (task of taskService.tasks(); track task.id) {            │
│    <div>{{ task.title }}</div>                                  │
│  }                                                               │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ Renders to DOM
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                       USER INTERFACE                             │
│  ╔═══════════════════════════════════════════════════════════╗ │
│  ║  Task Manager                                             ║ │
│  ║  ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐            ║ │
│  ║  │ Total: │ │ Done:  │ │ Todo:  │ │ 75%    │            ║ │
│  ║  │   8    │ │   6    │ │   2    │ │ ██████ │            ║ │
│  ║  └────────┘ └────────┘ └────────┘ └────────┘            ║ │
│  ║                                                           ║ │
│  ║  [✓] Buy groceries                                       ║ │
│  ║  [✓] Write code                                          ║ │
│  ║  [ ] Review PR                                           ║ │
│  ╚═══════════════════════════════════════════════════════════╝ │
└─────────────────────────────────────────────────────────────────┘
```

## Example: What Happens When You Click a Checkbox?

```
1. User clicks checkbox on "Review PR"
   │
   ▼
2. Component calls: taskService.toggleTaskCompletion(task)
   │
   ▼
3. Service updates backend via HTTP PUT
   │
   ▼
4. Signal Update:
   tasksSignal.update(tasks => 
     tasks.map(t => t.id === task.id ? updatedTask : t)
   )
   │
   ▼
5. AUTOMATIC CHAIN REACTION:
   │
   ├─▶ completedTasks() recalculates    (6 → 7)
   ├─▶ pendingTasks() recalculates      (2 → 1)
   ├─▶ completionPercentage() updates   (75% → 87.5%)
   └─▶ tasks() emits new array
   │
   ▼
6. UI Updates Automatically:
   - Checkbox becomes checked
   - "Completed" card shows 7
   - "Pending" card shows 1
   - Progress bar jumps to 87.5%
   - Task gets line-through styling

ALL OF THIS WITH ONE SIGNAL UPDATE
```

## Comparison: Signals vs Traditional Observable

### Traditional Observable Approach (OLD WAY)

```typescript
// Service
tasks$ = new BehaviorSubject<Task[]>([]);

getTotalTasks(): Observable<number> {
  return this.tasks$.pipe(
    map(tasks => tasks.length)
  );
}

// Component
totalTasks$: Observable<number>;
subscription: Subscription;

ngOnInit() {
  this.totalTasks$ = this.service.getTotalTasks();
  this.subscription = this.totalTasks$.subscribe(count => {
    // Do something
  });
}

ngOnDestroy() {
  this.subscription.unsubscribe(); // Must remember!
}

// Template
{{ totalTasks$ | async }}
```

### Signals Approach (NEW WAY)

```typescript
// Service
tasks = signal<Task[]>([]);

totalTasks = computed(() => this.tasks().length);

// Component
// Nothing needed! Just use it:

// Template
{{ taskService.totalTasks() }}

// No subscriptions, no cleanup, no memory leaks
```

## Key Concepts

### 1. Signal Creation

```typescript
// Writable signal - can be changed
const count = signal(0);

// Readonly signal - expose without mutation
const readonlyCount = count.asReadonly();
```

### 2. Reading Signals

```typescript
// Always call with ()
const value = count();  // Correct
const value = count;     // Wrong - gets the signal object
```

### 3. Updating Signals

```typescript
// Set - replace entire value
count.set(10);

// Update - modify based on current value
count.update(current => current + 1);

// For arrays
tasks.update(tasks => [...tasks, newTask]);
tasks.update(tasks => tasks.filter(t => t.id !== id));
tasks.update(tasks => tasks.map(t => t.id === id ? updated : t));
```

### 4. Computed Signals

```typescript
// Automatically tracks dependencies
const double = computed(() => count() * 2);
const total = computed(() => items().reduce((sum, item) => sum + item.price, 0));

// Can depend on other computed signals
const average = computed(() => total() / items().length);
```

## Important Notes

1. **Signals are synchronous** - Updates happen immediately
2. **Computed signals are lazy** - Only recalculate when read
3. **Computed signals are cached** - Won't recalculate if dependencies unchanged
4. **Signals work with OnPush** - Perfect for performance optimization
5. **Combine with RxJS** - Use RxJS for async, signals for state

## Use Cases

This pattern works well for:

- Real-time dashboards - Stats update instantly
- Forms with live validation - Computed errors
- Shopping carts - Auto-calculating totals
- Todo lists - Dynamic completion tracking
- Data tables - Filtering, sorting, pagination

All with minimal code and maximum performance.