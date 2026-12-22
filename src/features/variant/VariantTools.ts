import { CodecUtils } from "../../CodecUtils";
import { Variant, type CubeUvMap } from "./Variant";
import { VariantManager } from "./VariantManager.svelte.ts";


// i need to add interfaces so this code does not become unreadable
export const VariantTools = class VariantTools {
    static namespace: string = "outmoded_engine"


    public static generateAllVariants(): Map<string, any> {
        // DO NOT CHANGE DATA YOU WILL BREAK THINGS.
        // This is why we make data private kids.
        let variantMap = VariantManager.get().getCurrentVariantHolder()?.variantMap

        let variantDataMap: Map<string, any> = new Map<UUID, any>();
        
        variantMap?.forEach( (data, key) => { // why on gods grean earth does javascript use '=>' and not '->' for lambdas?
            // I just read the kotlin guide on higher-order functions and you can do some really wacky things with it
            // I may make my own annotation based system for java to do some odd stuff using bytebuddy code gen

            let variant = Object.fromEntries(this.generateVariantResource(key)) 
            variantDataMap.set(key, variant);
        })

        return variantDataMap;
    }

    public static generateVariantResource(variantId: string): Map<UUID, any> {
        VariantManager.get().generateUuidToNameMap(); // turns out this being called in model load fires to early or something like that
        let variant: Variant | undefined = VariantManager.get().getCurrentVariantHolder()?.variantMap.get(variantId)

        if (variant == undefined)
            return new Map<UUID, any>();

        let groupCubeMap: Map<UUID, Cube[]> = CodecUtils.groupFlatten();
        let resourceMap = new Map<UUID, any>();



        groupCubeMap.forEach((cubes, key) => {
            let num = 0;
            let textureMap = new Map<string, string>() // id : texture name

            let file = {
                format_version: "1.21.11",
                texture_size: [Project.texture_width, Project.texture_height],
                textures: {}, // map
                elements: [] as any[], // I think this is bad
                display: {
                    thirdperson_righthand: {
                        scale: [] as any[]
                    }
                }

            }

            const node = OutlinerNode.uuids[key];
            const group = node instanceof Group ? node : undefined;

            if (group == undefined){
                return;
            }
                
            let scaleFactor = CodecUtils.groupScaleFinder(group);

            cubes.forEach(cube => {
                if (cube == null){
                    return
                }

                let faces = new Map<string, any>();

                let uvMap = variant.defaultMap.get(cube.uuid);

                if (uvMap === undefined) {
                    return;
                }
                
                // this is very lazy

                let facesList: (keyof CubeUvMap)[] = ['north', 'east', 'south', 'west', 'up', 'down']
                
                facesList.forEach( i => {
                    if (typeof uvMap[i] === "string"){           
                        
                        let textName: string | undefined = VariantManager.get().uuidToNameMap.get(uvMap[i]);

                        if (textName !== undefined){
                            if (!textureMap.has(textName)){
                                textureMap.set(textName, num.toString())
                                num++;
                            }
                        }
                    }
                });


                for (const [face, data] of Object.entries(cube.faces)) {
                    let txt: false | Texture | null | undefined = data.getTexture();
                }
                
                console.log(textureMap)

                
                facesList.forEach( i => {
                    const uuid = uvMap[i];

                    

                    if (typeof uuid === "string"){
                        let texName = VariantManager.get().uuidToNameMap.get(uuid);

                        if (texName === undefined)
                            return;
                        
                        // this block here was helped by ai, I did not understand how to map uvs
                        // but basically as i understand it, blockbench and minecraft map uvs differently
                        //########################
                        const uvs = cube.faces[i].uv;

                        const fixedUvs = [
                            (uvs[0] / Project.texture_width) * 16,
                            (uvs[1] / Project.texture_height) * 16,
                            (uvs[2] / Project.texture_width) * 16,
                            (uvs[3] / Project.texture_height) * 16,
                        ];
                        //########################

                        faces.set(i, {
                            uv: fixedUvs,
                            texture: typeof uvMap[i] === "string" ? "#"+textureMap.get(texName) : "ERROR"
                        })
                    }
                });

                const offset = 8; // this should always be 8
                // if ai did not exist i would not have understood that
                // minecraft for some reason sets all its models origin to 8,8,8???? 
                // so I have to offset it by 8 on x,y,z :skull:
                 
                let cubeData = {
                    from: [
                        (cube.from[0] + offset) / scaleFactor,
                        (cube.from[1] + offset) / scaleFactor,
                        (cube.from[2] + offset) / scaleFactor
                    ],

                    to: [
                        (cube.to[0] + offset) / scaleFactor, 
                        (cube.to[1] + offset) / scaleFactor, 
                        (cube.to[2] + offset) / scaleFactor
                    ],

                    rotation: {
                        "x": cube.rotation[0], 
                        "y": cube.rotation[1], 
                        "z": cube.rotation[2], 

                        "origin": [
                            (cube.origin[0] + offset) / scaleFactor, 
                            (cube.origin[1] + offset) / scaleFactor, 
                            (cube.origin[2] + offset) / scaleFactor
                        ]},

                    faces: Object.fromEntries(faces)
                }

                
                
                
                let invertedTextureMap = new Map<string, string>() // id : texture name

                textureMap.forEach( (data, key) => {
                    invertedTextureMap.set(data, Project.namespace+":item/{model_name}/"+key);
                });

                file.textures = Object.fromEntries(invertedTextureMap);
                file.elements.push(cubeData);
                
            });

            file.display.thirdperson_righthand.scale[0] = scaleFactor;
            file.display.thirdperson_righthand.scale[1] = scaleFactor;
            file.display.thirdperson_righthand.scale[2] = scaleFactor;
            
            resourceMap.set(key, file) // maps group uuid as file name to model data

        });

        return resourceMap;
    }


    public static getAllTexturesBase64(): Map<string, string>{

        let result = new Map<string, string>();

        Texture.all.forEach( (texture) => {
            result.set(texture.name, texture.getBase64());
        })

        return result;
    }

}