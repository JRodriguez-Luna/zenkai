import { defineRelations } from "drizzle-orm";
import * as schema from "./schema";

export const relations = defineRelations(schema, (r) => ({
  character: {
    tags: r.many.tag({
      from: r.character.id.through(r.characterTag.characterId),
      to: r.tag.id.through(r.characterTag.tagId),
    }),
  },
}));
