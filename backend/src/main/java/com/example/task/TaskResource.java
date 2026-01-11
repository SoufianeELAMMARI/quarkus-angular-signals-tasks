package com.example.task;

import jakarta.transaction.Transactional;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.time.LocalDateTime;
import java.util.List;

@Path("/api/tasks")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class TaskResource {
    
    @GET
    public List<Task> getAllTasks() {
        return Task.listAll();
    }
    
    @GET
    @Path("/{id}")
    public Response getTask(@PathParam("id") Long id) {
        Task task = Task.findById(id);
        if (task == null) {
            return Response.status(Response.Status.NOT_FOUND).build();
        }
        return Response.ok(task).build();
    }
    
    @POST
    @Transactional
    public Response createTask(Task task) {
        task.id = null; // Ensure it's a new entity
        task.createdAt = LocalDateTime.now();
        task.completed = false;
        task.persist();
        return Response.status(Response.Status.CREATED).entity(task).build();
    }
    
    @PUT
    @Path("/{id}")
    @Transactional
    public Response updateTask(@PathParam("id") Long id, Task updatedTask) {
        Task task = Task.findById(id);
        if (task == null) {
            return Response.status(Response.Status.NOT_FOUND).build();
        }
        
        task.title = updatedTask.title;
        task.description = updatedTask.description;
        task.completed = updatedTask.completed;
        
        if (task.completed && task.completedAt == null) {
            task.completedAt = LocalDateTime.now();
        } else if (!task.completed) {
            task.completedAt = null;
        }
        
        return Response.ok(task).build();
    }
    
    @DELETE
    @Path("/{id}")
    @Transactional
    public Response deleteTask(@PathParam("id") Long id) {
        Task task = Task.findById(id);
        if (task == null) {
            return Response.status(Response.Status.NOT_FOUND).build();
        }
        task.delete();
        return Response.noContent().build();
    }
    
    @GET
    @Path("/stats")
    public Response getStats() {
        long total = Task.count();
        long completed = Task.count("completed", true);
        long pending = total - completed;
        
        return Response.ok(new TaskStats(total, completed, pending)).build();
    }
    
    // Inner class for stats
    public static class TaskStats {
        public long total;
        public long completed;
        public long pending;
        
        public TaskStats(long total, long completed, long pending) {
            this.total = total;
            this.completed = completed;
            this.pending = pending;
        }
    }
}
