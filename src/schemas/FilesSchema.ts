import { Schema, model } from "mongoose";
import {IFile, IFileType} from "@kaelteflow/shared";

const TypeSchema = new Schema<IFileType>({
    tag: { type: String, required: true },
    type: { type: String, required: true },
    ext: { type: Schema.Types.Mixed, required: true },
    mime: { type: String, required: true },
    score: { type: Number },
    pattern: { type: String },
    zipped: { type: Schema.Types.Mixed },
    magic: { type: Schema.Types.Mixed },
}, { timestamps: true, _id: false });

interface IFileDocument extends Omit<IFile, "user"> {
    user: Schema.Types.ObjectId;
}

const schema = new Schema<IFileDocument>({
    storage: { type: String, required: true, default: "local" },
    name: { type: String, required: true, trim: true },
    type: { type: TypeSchema, required: true },
    size: { type: Number, required: true },
    hash: { type: String, required: false, trim: true },
    pHash: { type: String, required: false, trim: true },
    preview: { type: String, required: false, trim: true },
    metadata: { type: Schema.Types.Mixed, required: false, default: {} },
    user: { type: Schema.Types.ObjectId, required: true },
}, { timestamps: true });

export default model<IFileDocument>("files", schema);