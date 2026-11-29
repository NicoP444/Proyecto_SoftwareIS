import { manejarError } from "../utils/errores.js";
import {
  calcularViabilidad,
  guardarGastosEstimados,
} from "../services/viabilidad.service.js";

// RF-P1-06: GET /api/viabilidad/evento/:id
export const ver = async (req, res) => {
  try {
    return res.json(
      await calcularViabilidad(Number(req.params.id), req.user.id_dueno),
    );
  } catch (error) {
    return manejarError(res, error);
  }
};

// RF-P1-06: PUT /api/viabilidad/evento/:id   { gastos_estimados }
export const guardarGastos = async (req, res) => {
  try {
    return res.json(
      await guardarGastosEstimados(
        Number(req.params.id),
        req.body,
        req.user.id_dueno,
      ),
    );
  } catch (error) {
    return manejarError(res, error);
  }
};