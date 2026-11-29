import { manejarError } from "../utils/errores.js";
import {
  listarEventos,
  crearEvento,
  eliminarEvento,
  actualizarEvento,
  listarHistorialEvento,
  listarHistorialGeneral,
} from "../services/evento.service.js";

// GET /api/eventos
export const getEventos = async (req, res) => {
  try {
    return res.json(await listarEventos(req.user));
  } catch (error) {
    return manejarError(res, error);
  }
};

// RF-P1-04: POST /api/eventos
export const postEvento = async (req, res) => {
  try {
    return res
      .status(201)
      .json(await crearEvento(req.body, req.user.id_dueno));
  } catch (error) {
    return manejarError(res, error);
  }
};

// RF-P1-08: DELETE /api/eventos/:id   { motivo }
export const deleteEvento = async (req, res) => {
  try {
    await eliminarEvento(
      Number(req.params.id),
      req.body.motivo,
      req.user.id_dueno,
    );
    return res.status(204).send();
  } catch (error) {
    return manejarError(res, error);
  }
};

// RF-P1-07: PUT /api/eventos/:id
export const putEvento = async (req, res) => {
  try {
    return res.json(
      await actualizarEvento(
        Number(req.params.id),
        req.body,
        req.user.id_dueno,
      ),
    );
  } catch (error) {
    return manejarError(res, error);
  }
};

// GET /api/eventos/:id/historial
export const getHistorialEvento = async (req, res) => {
  try {
    return res.json(
      await listarHistorialEvento(Number(req.params.id), req.user),
    );
  } catch (error) {
    return manejarError(res, error);
  }
};

// GET /api/eventos/historial?evento=N
export const getHistorialGeneral = async (req, res) => {
  try {
    return res.json(await listarHistorialGeneral(req.user, req.query.evento));
  } catch (error) {
    return manejarError(res, error);
  }
};