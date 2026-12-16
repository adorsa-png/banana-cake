export class SimulationController {
  #service;

  constructor({ service }) {
    this.#service = service;
  }

  // making the short version of the entity
  #toSummary(entity) {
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

  // creating the simulation from the request
  create = (req, res) => {
    const entity = this.#service.runAndSave(req.validated.body);
    res.status(201).json({ data: entity });
  };

  // reading the list from the request
  list = (req, res) => {
    const { algorithm, limit, offset } = req.validated.query;
    const { items, total } = this.#service.list({ algorithm, limit, offset });
    res.status(200).json({
      data: items.map((entity) => this.#toSummary(entity)),
      meta: { total, limit, offset },
    });
  };

  // reading one simulation from the request
  getById = (req, res) => {
    const entity = this.#service.getById(req.validated.params.id);
    res.status(200).json({ data: entity });
  };

  // deleting the simulation from the request
  remove = (req, res) => {
    this.#service.remove(req.validated.params.id);
    res.status(204).send();
  };

  // comparing both algorithms from the request
  compare = (req, res) => {
    const result = this.#service.compare(req.validated.body);
    res.status(200).json({ data: result });
  };
}
``