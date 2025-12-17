import { z } from "zod";

export const SignupSchema = z.object({
    username:z.string().min(1).max(100),
    password:z.string()
})

export const SigninSchema = z.object({
    username:z.string().min(1).max(100),
    password:z.string()
})

export const PositionSchema = z.object({
    x: z.number(),
    y: z.number(),
});

export const CredentialsTypesSchema = z.object({
    title: z.string(),
    required: z.boolean(),
});

export const NodeDataTypeEnum = z.enum(["ACTION", "TRIGGER"]);

export const NodeDataSchema = z.object({
    kind: NodeDataTypeEnum, 
    metadata: z.any(), 
});

export const MetaDataSchema = z.object({
    title:z.string(),
    description:z.string(),
    kind:z.string()
})

export const EdgesSchema = z.object({
    id: z.string(),
    source: z.string(),
    target: z.string(),
});

// ==========================================================
// 2. Nodes and Users
// ==========================================================

// --- UserModel (For validation/creation) ---
export const UserCreationSchema = z.object({
    username: z.string().min(1).max(100),
    password: z.string(),
});

// --- NodesModel ---
export const NodesSchema = z.object({
    id: z.string(),
    title: z.string(),
    description: z.string(),
    // Corresponds to the enum type: ["ACTION", "TRIGGER"]
    type: NodeDataTypeEnum, 
    // Corresponds to [CredentialsTypesSchema]
    credentialsType: z.array(CredentialsTypesSchema),
    metaDataSchema: z.array(MetaDataSchema)
});

export const WorkflowNodesSchema = z.object({
    id: z.string(),
    position: PositionSchema,
    type: z.string(),
    credentials: z.any().optional(), 
    nodeId: z.string().optional(),
    data: NodeDataSchema
})

// ==========================================================
// 3. Workflow and Executions
// ==========================================================

// --- WorkflowSchema ---
export const WorkflowSchema = z.object({
    // Corresponds to mongoose.Types.ObjectId (the reference to the User)
    userId: z.string(), 
    // Array of nested schemas
    nodes: z.array(WorkflowNodesSchema),
    // Array of nested schemas
    edges: z.array(EdgesSchema),
});

// --- ExecutionsSchema ---
export const ExecutionStatusEnum = z.enum(["PENDING", "SUCCESS", "FAILURE"]);

export const ExecutionsSchema = z.object({
    // Corresponds to mongoose.Types.ObjectId (the reference to the Workflow)
    workflowId: z.string(), 
    // Corresponds to Schema.Types.Mixed (the snapshot of the workflow)
    workflows: z.any().optional(), 
    // Corresponds to the enum type: ["PENDING", "SUCCESS", "FAILURE"]
    status: ExecutionStatusEnum, 
    // Date/Time fields
    startTime: z.union([z.date(), z.string()]), // Accepts Date object or ISO string
    endTime: z.union([z.date(), z.string()]).optional(),
});