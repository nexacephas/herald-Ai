"use client";

import { createClient } from "@/lib/supabase/client";
import type { DesignType, Json } from "@/lib/supabase/database.types";

export type DesignAsset = {
  key: string;
  fileName: string;
  blob: Blob;
  contentType: string;
};

export async function saveDesignToHistory({
  designType,
  title,
  assets,
  createPayload,
}: {
  designType: DesignType;
  title: string;
  assets: DesignAsset[];
  createPayload: (assetPaths: Record<string, string>) => Json;
}) {
  const supabase = createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) {
    throw new Error(`Could not verify your account: ${userError.message}`);
  }
  if (!user) {
    throw new Error("Sign in again before saving this design.");
  }

  const designId = crypto.randomUUID();
  const uploadedPaths: string[] = [];
  const assetPaths: Record<string, string> = {};

  try {
    for (const asset of assets) {
      const path = `${user.id}/${designId}/${asset.fileName}`;
      const { error } = await supabase.storage
        .from("design-assets")
        .upload(path, asset.blob, {
          contentType: asset.contentType,
          upsert: false,
        });

      if (error) {
        throw new Error(`Could not upload ${asset.fileName}: ${error.message}`);
      }

      uploadedPaths.push(path);
      assetPaths[asset.key] = path;
    }

    const exportPath = assetPaths.export;
    if (!exportPath) {
      throw new Error("A downloadable export is required to save this design.");
    }

    const { error: insertError } = await supabase.from("designs").insert({
      id: designId,
      design_type: designType,
      title,
      payload: createPayload(assetPaths),
      export_path: exportPath,
      text_path: assetPaths.text ?? null,
      created_by: user.id,
    });

    if (insertError) {
      throw new Error(`Could not save this design: ${insertError.message}`);
    }
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Could not save this design. Please try again.";
    if (uploadedPaths.length > 0) {
      const { error: cleanupError } = await supabase.storage
        .from("design-assets")
        .remove(uploadedPaths);
      if (cleanupError) {
        throw new Error(
          `${message} Temporary files could not be removed: ${cleanupError.message}`,
        );
      }
    }
    throw new Error(message);
  }

  return designId;
}
