import { Router } from "express";
import { Lugar } from "../models/lugar.model";

export const lugarRouter = Router();

lugarRouter.get("/", async (_req, res) => {
    try {
        const lugares = await Lugar.find();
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
