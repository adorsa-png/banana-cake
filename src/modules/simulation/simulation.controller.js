function toSummary(entity) {
  return {
    id: entity.id,
    label: entity.label,
    algorithm: entity.algorithm,
    diskSize: entity.diskSize,
    initialHead: entity.initialHead,
    direction: entity.direction,
    requestCount: entity.requests.length,
    totalMovement: entity.result.metrics.totalMovement,
    averageSeek: entity.result.metrics.averageSeek,
    createdAt: entity.createdAt,
  };
}

export function createSimulationController({ service }) {
  return {
    create(req, res) {
      const entity = service.runAndSave(req.validated.body);
      res.status(201).json({ data: entity });
    },

    list(req, res) {
      const { algorithm, limit, offset } = req.validated.query;
      const { items, total } = service.list({ algorithm, limit, offset });
      res.status(200).json({
        data: items.map(toSummary),
        meta: { total, limit, offset },
      });
    },

    getById(req, res) {
      const entity = service.getById(req.validated.params.id);
      res.status(200).json({ data: entity });
    },

    remove(req, res) {
      service.remove(req.validated.params.id);
      res.status(204).send();
    },

    compare(req, res) {
      const result = service.compare(req.validated.body);
      res.status(200).json({ data: result });
    },
  };
}
