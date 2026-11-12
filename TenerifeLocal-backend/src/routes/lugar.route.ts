import { Router } from "express";
import { Lugar } from "../models/lugar.model";

export const lugarRouter = Router();

lugarRouter.get("/", async (req, res) => {
    try {
        const { texto, gustos } = req.query;
        const filtro: any = {};

        // Búsqueda por texto (nombre o descripción)
        if (texto && typeof texto === 'string') {
            filtro.$or = [
                { nombre: { $regex: texto, $options: 'i' } },
                { descripcion: { $regex: texto, $options: 'i' } }
            ];
        }

        // Búsqueda cruzada con los gustos del usuario
        if (gustos && typeof gustos === 'string') {
            const gustosArray = gustos.split(',');
            filtro.categorias = { $in: gustosArray };
        }

        const lugares = await Lugar.find(filtro);
        res.status(200).json(lugares);
    } catch (error) {
        res.status(500).json({ message: error instanceof Error ? error.message : "Error desconocido" });
    }
});

lugarRouter.post("/", async (req, res) => {
    try {
        const nuevoLugar = new Lugar(req.body);
        const savedLugar = await nuevoLugar.save();
        res.status(201).json(savedLugar);
    } catch (error) {
        res.status(400).json({ message: error instanceof Error ? error.message : "Error desconocido" });
    }
});