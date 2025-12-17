import mongoose, { Schema } from 'mongoose';

const UserSchema = new Schema({
  username: {
    type: String,
    required: true,
    unique: true,
  },
  password: {
    type: String,
    required: true,
  },
});

const EdgesSchema = new Schema(
  {
    id: {
      type: String,
      required: true,
    },
    source: {
      type: String,
      required: true,
    },
    target: {
      type: String,
      required: true,
    },
  },
  {
    _id: false,
  }
);

const PositionSchema = new Schema(
  {
    x: {
      type: Number,
      required: true,
    },
    y: {
      type: Number,
      required: true,
    },
  },
  {
    _id: false,
  }
);

const CredentialsTypesSchema = new Schema({
  title: {
    type: String,
    required: true,
  },
  required: {
    type: Boolean,
    required: true,
  },
});

const metaDataSchema = new Schema({
  kind: {
    type: String,
    required: true,
  },
  title: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    required: true,
  },
});

const NodesSchema = new Schema({
  id: {
    type: String,
    required: true,
  },
  title: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    required: true,
  },
  type: {
    type: String,
    enum: ['ACTION', 'TRIGGER'],
    required: true,
  },
  credentialsType: [CredentialsTypesSchema],
  metaDataSchema: [metaDataSchema],
});

const NodeDataSchema = new Schema(
  {
    kind: {
      type: String,
      enum: ['ACTION', 'TRIGGER'],
    },
    metadata: Schema.Types.Mixed,
  },
  {
    _id: false,
  }
);

const WorkflowNodesSchema = new Schema(
  {
    id: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      required: true,
    },
    position: PositionSchema,
    credentials: Schema.Types.Mixed,
    nodeId: {
      type: mongoose.Types.ObjectId,
      ref: 'Nodes',
    },
    data: NodeDataSchema,
  },
  {
    _id: false,
  }
);

const WorkflowSchema = new Schema({
  userId: {
    type: mongoose.Types.ObjectId,
    required: true,
    ref: 'User',
  },
  nodes: [WorkflowNodesSchema],
  edges: [EdgesSchema],
});

const ExecutionsSchema = new Schema({
  workflowId: {
    type: mongoose.Types.ObjectId,
    required: true,
    ref: 'Workflows',
  },
  workflows: {
    type: Schema.Types.Mixed,
  },
  status: {
    type: String,
    enum: ['PENDING', 'SUCCESS', 'FAILURE'],
    required: true,
  },
  startTime: {
    type: Date,
    default: Date.now(),
    required: true,
  },
  endTime: {
    type: Date,
  },
});

export const WorkflowModel = mongoose.model('Workflows', WorkflowSchema);
export const NodesModel = mongoose.model('Nodes', NodesSchema);
export const UserModel = mongoose.model('User', UserSchema);
export const ExecutionsModel = mongoose.model('Executions', ExecutionsSchema);
