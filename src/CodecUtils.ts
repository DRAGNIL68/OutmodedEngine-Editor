
export const CodecUtils = class CodecUtils {
    
    public static groupFlatten(): Map<UUID, Cube[]> {
        let cubeMap = new Map<UUID, Cube[]>();
        
        Cube.all.forEach( (cube: Cube) => {         
            let pr = cube.parent;

            if (!(pr instanceof Group)){
                return;
            }

            let cubes: Cube[];

            if (cubeMap.has(pr.uuid)) {
                cubes = cubeMap.get(pr.uuid)!;
                cubes.push(cube.getUndoCopy());
            }
            else {
                cubes = [cube.getUndoCopy()]
            }

            cubeMap.set(pr.uuid, cubes);
        });

        return cubeMap;
    }

    private static scaleFactorBlock(cFactor: number, val: number){
        let abs = Math.abs(val+8);
        if (Math.abs(val+8) > 16){
            let newScaleFactor = abs/16;
            if (cFactor < newScaleFactor) {cFactor = newScaleFactor;};
        }

        return cFactor;
    }
    
    public static groupScaleFinder(group: Group){
        let scaleFactorX = 1;
        let scaleFactorY = 1;
        let scaleFactorZ = 1;

        for (const element of group.children){
            if (!(element instanceof Cube)){
                continue;
            }
            // this code is quite hard to follow,
            // but all it really does is find the scale factor of each pair of cords
            scaleFactorX = CodecUtils.scaleFactorBlock(scaleFactorX, element.to[0]); // x
            scaleFactorX = CodecUtils.scaleFactorBlock(scaleFactorX, element.from[0]);

            scaleFactorY = CodecUtils.scaleFactorBlock(scaleFactorY, element.to[1]); // y
            scaleFactorY = CodecUtils.scaleFactorBlock(scaleFactorY, element.from[1]);

            scaleFactorZ = CodecUtils.scaleFactorBlock(scaleFactorZ, element.to[2]); // z
            scaleFactorZ = CodecUtils.scaleFactorBlock(scaleFactorZ, element.from[2]);
        }
        
        return [scaleFactorX, scaleFactorY, scaleFactorZ];
    }    
}

