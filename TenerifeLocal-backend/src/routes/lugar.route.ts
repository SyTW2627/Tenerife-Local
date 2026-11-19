import { Router } from "express";
import mongoose from "mongoose";
import { Lugar } from "../models/lugar.model";
import { verificarToken, soloAdmin, type AuthRequest } from "../middlewares/auth.middleware";

export const lugarRouter = Router();

// Convierte "montana" o "volcánico" en una expresión regular insensible a tildes y ñ
function crearRegexSinTildes(texto: string): string {
    const limpio = texto
        .trim()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "") // Quita tildes del texto buscado
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); // Escapa caracteres especiales de regex

    return limpio
        .replace(/a/gi, "[aáàäâ]")
        .replace(/e/gi, "[eéèëê]")
        .replace(/i/gi, "[iíìïî]")
        .replace(/o/gi, "[oóòöô]")
        .replace(/u/gi, "[uúùüû]")
        .replace(/n/gi, "[nñ]");
}

// GET / - Público: Permite listar, buscar por texto y filtrar por gustos o valoraciones
lugarRouter.get("/", async (req, res) => {
    try {
        const { texto, gustos, orden } = req.query;
        const filtro: any = {};

        // 1. Filtro de texto insensible a tildes y mayúsculas
        if (texto && typeof texto === 'string' && texto.trim() !== '') {
            const patron = crearRegexSinTildes(texto);
            filtro.$or = [
                { nombre: { $regex: patron, $options: 'i' } },
                { descripcion: { $regex: patron, $options: 'i' } },
                { categorias: { $regex: patron, $options: 'i' } }
            ];
        }

        // 2. Filtro de gustos
        if (gustos && typeof gustos === 'string') {
            const gustosArray = gustos.split(',');
            filtro.categorias = { $in: gustosArray };
        }

        // 3. Pipeline de agregación (Unimos Lugares con sus Reseñas)
        const pipeline: any[] = [{ $match: filtro }];

        pipeline.push({
            $lookup: {
                from: "resenas",
                localField: "_id",
                foreignField: "referenciaId",
                as: "resenas_data"
            }
        });

        // 4. Calculamos campos virtuales para poder ordenar
        pipeline.push({
            $addFields: {
                cantidadResenas: { $size: "$resenas_data" },
                promedioValoracion: { $ifNull: [{ $avg: "$resenas_data.puntuacion" }, 0] }
            }
        });

        // 5. Ocultamos el bloque crudo de reseñas
        pipeline.push({
            $project: { resenas_data: 0 }
        });

        // 6. Aplicamos el orden elegido por el usuario
        if (orden === 'valoracion') {
            pipeline.push({ $sort: { promedioValoracion: -1 } });
        } else if (orden === 'resenas') {
            pipeline.push({ $sort: { cantidadResenas: -1 } });
        }

        const lugares = await Lugar.aggregate(pipeline);
        res.status(200).json(lugares);
    } catch (error) {
        res.status(500).json({ message: error instanceof Error ? error.message : "Error desconocido" });
    }
});

// GET /:id - Público: Devuelve el detalle de un lugar
lugarRouter.get("/:id", async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: "El identificador del lugar no es válido" });
        }

        const lugar = await Lugar.findById(id);
        if (!lugar) {
            return res.status(404).json({ message: "No se encontró el lugar solicitado" });
        }

        res.status(200).json(lugar);
    } catch (error) {
        res.status(500).json({ message: error instanceof Error ? error.message : "Error desconocido" });
    }
});

// POST / - Protegido: Solo usuarios autenticados con token JWT pueden crear un lugar nuevo
lugarRouter.post("/", verificarToken, async (req: AuthRequest, res) => {
    try {
        const nuevoLugar = new Lugar(req.body);
        const savedLugar = await nuevoLugar.save();
        res.status(201).json(savedLugar);
    } catch (error) {
        res.status(400).json({ message: error instanceof Error ? error.message : "Error desconocido" });
    }
});