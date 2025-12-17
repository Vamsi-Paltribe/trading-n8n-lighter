import { execute as executeLighter } from './lighter';

export type NodeDocument = {
  id: string;
  type: string;
  data: {
    kind: 'TRIGGER' | 'ACTION' | null | undefined;
    metadata: any;
  };
  credentials?: any;
  nodeId: string;
};

type EdgeDocument = {
  source: string;
  target: string;
};

// dsa logic
export async function execute(nodes: NodeDocument[], edges: EdgeDocument[]) {
  const trigger = nodes.find((node) => node?.data.kind === 'TRIGGER');
  if (!trigger) return;
  await executeRecursive(trigger?.id, nodes, edges);
}

export async function executeRecursive(sourceId: string, nodes: NodeDocument[], edges: EdgeDocument[]) {
  const nodesToExecute = edges.filter(({ source }) => source === sourceId).map(({ target }) => target);

  await Promise.all(
    nodesToExecute.map(async (nodeClientId) => {
      const node = nodes.find(({ id }) => id === nodeClientId);
      const metadata = node?.data.metadata;
      if (!node) return;
      switch (node.type) {
        case 'lighter':
          await executeLighter(metadata?.type, metadata.qty, metadata.symbol, metadata.apikey, metadata.apiIndex, metadata.accountIndex);
      }
    })
  );

  await Promise.all(nodesToExecute.map((id) => executeRecursive(id, nodes, edges)));
}
