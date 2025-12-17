import { execute } from './execute';
import mongoose from 'mongoose';
import connectDB from '../db/connect';
import { ExecutionsModel, WorkflowModel } from '../db/models';

// goal is to create a loop and find the trigger type and fire execution
await connectDB();
async function main() {
  const LOOP_DELAY_MS = 1000;
  while (1) {
    const workflows = await WorkflowModel.find({});
    const executionPromises = workflows.map(async (workflow) => {
      const trigger = workflow.nodes.find((node) => node.data?.kind === 'TRIGGER');
      if (!trigger) return;
      switch (trigger?.type) {
        case 'timer':
          const timeInS = trigger.data?.metadata.time;
          const execution = await ExecutionsModel.findOne({
            workflowId: workflow.id,
          }).sort({
            startTime: 'desc',
          });
          // if execution is not there fire off execution
          if (!execution || new Date(execution.startTime).getTime() < Date.now() - timeInS * 1000) {
            const execution = await ExecutionsModel.create({
              workflowId: workflow.id,
              status: 'PENDING',
              startTime: new Date(),
            });
            await execute(workflow.nodes, workflow.edges);
            execution.endTime = new Date();
            console.log('execution', execution.status);
            execution.status = 'SUCCESS';
            await execution.save();
          }
      }
    });
    await new Promise((resolve) => setTimeout(resolve, LOOP_DELAY_MS));
  }
}

await main();
