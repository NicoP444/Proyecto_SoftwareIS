import { manejarError } from "../utils/errores.js";
import {
  listarClientes,
  crearCliente,
  modificarCliente,
  eliminarCliente,
} from "../services/cliente.service.js";

// RF-P1-01: GET /api/clientes?buscar=...&limite=...
export const getClientes = async (req, res) => {
  try {
    const buscar = req.query.buscar ?? "";
    // límite opcional entre 1 y 100 (con un negativo, Prisma tomaría los últimos registros)
    const limiteNum = Number(req.query.limite);
    const limite =
      Number.isInteger(limiteNum) && limiteNum > 0
        ? Math.min(limiteNum, 100)
        : undefined;
    return res.json(await listarClientes(req.user.id_dueno, { buscar, limite }));
  } catch (error) {
    return manejarError(res, error);
  }
};

// RF-P1-01: POST /api/clientes
export const postCliente = async (req, res) => {
  try {
    return res
      .status(201)
      .json(await crearCliente(req.user.id_dueno, req.body));
  } catch (error) {
    return manejarError(res, error);
  }
};

// RF-P1-01: PUT /api/clientes/:id
export const putCliente = async (req, res) => {
  try {
    return res.json(
      await modificarCliente(
        req.user.id_dueno,
        Number(req.params.id),
        req.body,
      ),
    );
  } catch (error) {
    return manejarError(res, error);
  }
};

// RF-P1-01: DELETE /api/clientes/:id
export const deleteCliente = async (req, res) => {
  try {
    await eliminarCliente(req.user.id_dueno, Number(req.params.id));
    return res.json({ mensaje: "Cliente eliminado" });
  } catch (error) {
    return manejarError(res, error);
  }
};