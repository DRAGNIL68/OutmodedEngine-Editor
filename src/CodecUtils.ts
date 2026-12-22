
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

    // finds how mouch a group has to be scaled down by to fit in the 48x48x48 limmit
    public static groupScaleFinder(group: Group){
        let scaleFactor = 1;

        for (const element of group.children){
            if (!(element instanceof Cube)){
                continue;
            }
            

            
            for (const val of element.from){
                if (val < 48) continue; // stop it if its invalid

                let newScaleFactor = val/48;
                if (scaleFactor < newScaleFactor) {scaleFactor = newScaleFactor;};    
            }

        }
        
        return scaleFactor;
    }    
}

