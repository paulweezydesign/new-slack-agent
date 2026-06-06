# Workflow & Project Persistence Implementation Guide

## Overview

This document provides a comprehensive guide to the workflow and project persistence implementation in the Dev Agency application. The system now supports full CRUD operations with MongoDB persistence, API endpoints, and proper data flow.

## Architecture Overview

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Frontend      │    │   API Routes     │    │   Database      │
│   Components    │────│   /api/workflows │────│   MongoDB       │
│   (React/Next)  │    │   /api/projects  │    │   Collections   │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

## Database Models

### Workflow Model (`src/lib/models/Workflow.ts`)

**Collection**: `workflows`

**Key Features**:
- Full workflow lifecycle management
- Multi-phase project support
- Task assignment and tracking
- Team configuration
- Metrics calculation
- Multi-tenant isolation

**Schema Structure**:
```typescript
interface IWorkflow {
  id: string;                    // Unique workflow identifier
  projectId: string;             // Associated project ID
  tenantId: string;              // Multi-tenant isolation
  name: string;                  // Workflow name
  description: string;           // Workflow description
  currentPhase: WorkflowPhase;   // Current phase of execution
  status: WorkflowStatus;        // Overall workflow status
  phases: WorkflowPhaseDefinition[]; // Workflow phases
  tasks: WorkflowTask[];         // Associated tasks
  teamConfiguration: TeamConfig; // Agent assignments
  timeline: Timeline;            // Start/end dates
  metadata: Metadata;            // Creation/update info
  metrics?: WorkflowMetrics;     // Performance metrics
}
```

**Indexes**:
- `{ tenantId: 1, status: 1, 'timeline.startDate': -1 }` - Main query index
- `{ tenantId: 1, projectId: 1 }` - Project association
- `{ tenantId: 1, currentPhase: 1 }` - Phase filtering
- `{ 'teamConfiguration.agents.agentId': 1 }` - Agent lookup
- `{ id: 1 }` (unique) - Primary identifier

### Project Model (`src/lib/models/Project.ts`)

**Collection**: `projects`

**Key Features**:
- Project lifecycle management
- Budget tracking
- Requirements management
- Deliverable tracking
- Multi-tenant isolation

## API Endpoints

### Workflow API (`/api/workflows`)

#### GET `/api/workflows`
**Purpose**: Retrieve workflows with filtering and pagination

**Query Parameters**:
- `tenantId` (optional): Filter by tenant
- `projectId` (optional): Filter by project
- `status` (optional): Filter by status
- `page` (optional): Page number for pagination
- `limit` (optional): Results per page

**Response**:
```json
{
  "workflows": [/* ProjectWorkflow[] */],
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 100,
    "totalPages": 2
  }
}
```

#### POST `/api/workflows`
**Purpose**: Create a new workflow

**Body**: `ProjectWorkflow` object

**Response**: Created workflow with metrics

#### PUT `/api/workflows`
**Purpose**: Update existing workflow

**Body**: Workflow updates object

### Individual Workflow API (`/api/workflows/[id]`)

#### GET `/api/workflows/[id]`
**Purpose**: Get specific workflow by ID

#### PUT `/api/workflows/[id]`
**Purpose**: Update specific workflow

#### DELETE `/api/workflows/[id]`
**Purpose**: Soft delete workflow (sets status to 'cancelled')

### Project API (`/api/projects`)

Similar structure to workflows API with full CRUD operations.

## Frontend Implementation

### Data Flow

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│  Components     │    │  Zustand Store  │    │  API Service    │
│  - Creation     │────│  - State Mgmt   │────│  - HTTP Calls   │
│  - Visualization│    │  - Actions      │    │  - Error Handle │
│  - Management   │    │  - Selectors    │    │  - Transform    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### Key Components

#### WorkflowCreationModal
**Location**: `src/components/dashboard/WorkflowCreationModal.tsx`

**Functionality**:
1. Creates workflow via WorkflowOrchestrator
2. Persists to database via API call
3. Updates Zustand store for immediate UI update
4. Handles errors gracefully

**Data Flow**:
```typescript
// 1. Create workflow object
const result = await orchestrator.createProjectWorkflow(/*...*/);

// 2. Persist to database
const persistResponse = await fetch('/api/workflows', {
  method: 'POST',
  body: JSON.stringify(result.workflow)
});

// 3. Update store
addWorkflow(persistResult.workflow);
```

#### WorkflowVisualization
**Location**: `src/components/dashboard/WorkflowVisualization.tsx`

**Functionality**:
1. Loads workflows from API on mount
2. Falls back to sample data if API fails
3. Displays workflows in multiple views (Timeline, Kanban)
4. Handles real-time updates

**Loading Strategy**:
```typescript
// Try API first
const response = await fetch('/api/workflows?tenantId=default-tenant');

if (response.ok) {
  const data = await response.json();
  setWorkflows(data.workflows);
} else {
  // Fallback to sample data
  const sampleWorkflows = getSampleWorkflows();
  setWorkflows(sampleWorkflows);
}
```

### Zustand Store Integration

**Location**: `src/stores/dashboardStore.ts`

**Key Actions**:
- `setWorkflows(workflows)`: Replace entire workflow array
- `addWorkflow(workflow)`: Add single workflow
- `updateWorkflow(id, updates)`: Update existing workflow

**State Structure**:
```typescript
interface DashboardState {
  workflows: ProjectWorkflow[];
  workflowMetrics: Record<string, WorkflowMetrics>;
  isLoadingWorkflows: boolean;
  // ... other state
}
```

## Error Handling

### Database Errors
- Connection timeouts: Graceful fallback to cached data
- Validation errors: Clear user feedback
- Duplicate key errors: Specific error messages

### API Errors
- 401 Unauthorized: Redirect to login
- 404 Not Found: Clear error messages
- 500 Server Error: Retry mechanisms

### Frontend Errors
- Network failures: Offline mode with local data
- Validation errors: Real-time form validation
- State corruption: Automatic recovery

## Testing Strategy

### Database Tests
- Model validation
- Index performance
- Multi-tenant isolation
- Metrics calculation

### API Tests
- CRUD operations
- Authentication
- Error scenarios
- Pagination

### Frontend Tests
- Component rendering
- User interactions
- Data flow
- Error states

## Performance Optimizations

### Database
- Proper indexing for common queries
- Connection pooling
- Query optimization
- Aggregation pipelines for metrics

### API
- Response caching
- Pagination for large datasets
- Compressed responses
- Rate limiting

### Frontend
- Lazy loading of components
- Memoization of expensive calculations
- Virtual scrolling for large lists
- Optimistic updates

## Security Considerations

### Authentication
- JWT token validation
- Session management
- Role-based access control

### Data Protection
- Multi-tenant isolation
- Input validation
- SQL injection prevention
- XSS protection

### API Security
- Rate limiting
- CORS configuration
- Request size limits
- Error message sanitization

## Monitoring & Logging

### Database Monitoring
- Connection health
- Query performance
- Index usage
- Error rates

### API Monitoring
- Response times
- Error rates
- Request volumes
- User activity

### Frontend Monitoring
- Performance metrics
- Error tracking
- User interactions
- Load times

## Deployment Considerations

### Database
- MongoDB Atlas recommended for production
- Proper backup strategies
- Index maintenance
- Scaling considerations

### API
- Load balancing
- Auto-scaling
- Health checks
- Graceful shutdowns

### Frontend
- CDN deployment
- Asset optimization
- Error boundaries
- Progressive loading

## Troubleshooting

### Common Issues

1. **MongoDB Connection Timeouts**
   - Check network connectivity
   - Verify connection string
   - Review firewall settings
   - Monitor connection pool

2. **Duplicate Index Warnings**
   - Remove `unique: true` from schema fields
   - Use explicit index definitions
   - Check for conflicting indexes

3. **API Authentication Failures**
   - Verify JWT tokens
   - Check session configuration
   - Review NextAuth setup

4. **Frontend State Issues**
   - Clear browser cache
   - Check Zustand devtools
   - Verify API responses

### Debug Tools

1. **Database**: MongoDB Compass for query analysis
2. **API**: Postman for endpoint testing
3. **Frontend**: React DevTools + Zustand DevTools
4. **Network**: Browser DevTools Network tab

## Future Enhancements

### Planned Features
- Real-time collaboration
- Advanced workflow templates
- Automated task assignment
- Performance analytics
- Mobile application

### Technical Improvements
- GraphQL API implementation
- Microservices architecture
- Event-driven updates
- Advanced caching strategies

## Migration Guide

### From Sample Data to Production
1. Deploy database models
2. Run data migration scripts
3. Update environment variables
4. Test API endpoints
5. Deploy frontend changes

### Backup and Recovery
1. Regular MongoDB backups
2. API configuration backups
3. Code repository maintenance
4. Disaster recovery procedures

## Conclusion

The workflow and project persistence implementation provides a robust foundation for managing multi-agent development workflows. The system supports full CRUD operations, proper error handling, and scalable architecture suitable for production deployment.

For questions or issues, refer to the troubleshooting section or contact the development team.