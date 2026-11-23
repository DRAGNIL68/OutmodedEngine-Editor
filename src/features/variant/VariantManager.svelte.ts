import { VariantHolder } from "./VariantHolder.svelte.ts";
import { mount, unmount } from 'svelte';
import VariantPanel from "./VariantPanel.svelte";
import { Variant, type CubeUvMap } from "./Variant";



export class VariantManager{
    public list: string[] = $state(["test1"]);

    private variantHolderMap = new Map<string, VariantHolder>();
    private currentVariantHolder: VariantHolder | undefined = $state(undefined)
    
    public uuidToNameMap = new Map<string, UUID>();

    private static instance: VariantManager = new VariantManager();
    public static get(): VariantManager {
        return this.instance;
    }

    public generateUuidToNameMap(){
        this.uuidToNameMap.clear();
        Texture.all.forEach( texture => {
            this.uuidToNameMap.set(texture.uuid, texture.name);
        })
    }

    public generateVariantGui(){
        VariantManager.get().list.length = 0

        if (this.currentVariantHolder === undefined)
            return;

        this.currentVariantHolder.variantMap.forEach( (data, key) => {
            VariantManager.get().list.push(key)
        });
    }

    public loadVariants(json: string){
        if (Project.format.id !== "outmoded_template"){
            console.log("error with variant save data")
            return;
        }

        const data = JSON.parse(json);

        Object.keys(data).forEach(key => {
            const variantData = data[key]
            let isDefault = false;
            const name = variantData.name;

            if (name === "default"){
                isDefault = true;
            }

            let variant = new Variant(isDefault, true);

            if (this.currentVariantHolder?.currentVariant){
                this.currentVariantHolder.currentVariant = "default"
            }

            const uvMapData = variantData.uvMap;
            Object.keys(uvMapData).forEach(uvKey => {
                const cubeUv = uvMapData[uvKey];

                let uvMap: CubeUvMap = {
                    down: cubeUv.down,
                    east: cubeUv.east,
                    north: cubeUv.north,
                    south: cubeUv.south,
                    up: cubeUv.up,
                    west: cubeUv.west
                }
                variant.defaultMap.set(uvKey, uvMap)
            })


            this.currentVariantHolder?.variantMap.set(name, variant);
        });
    
    }

    public saveVariants(): string {
        if (Project.format.id !== "outmoded_template")
            return "";

        let list: any[] = []

        this.currentVariantHolder?.variantMap.forEach((variant, key) => {
            list.push({
                name: key,
                uvMap: Object.fromEntries(variant.defaultMap)
            })
        })
        return JSON.stringify(list, null, 4);
    }

    public bindEvents(){

        Blockbench.on("save_project", event => {
            if (Project.format.id !== "outmoded_template")
                return;
        });

        Blockbench.on("load_project", event => {
            if (event.model.meta.model_format !== "outmoded_template")
                return;

            console.log("project loaded")

            let varinatHolder = this.variantHolderMap.get(Project.uuid)

            if (varinatHolder !== undefined){ // this is for new projects that are created                
            
                this.currentVariantHolder = varinatHolder;

                this.loadVariants(event.model.variants_json);

                this.generateUuidToNameMap()

                this.generateVariantGui(); 

                console.log("Variants of Project "+Project.uuid+" have been loaded")
            }
        })


        Blockbench.on("select_project", event => {
            if (event.project.format.id !== "outmoded_template"){
                return;
            }
                
            let varinatHolder = this.variantHolderMap.get(event.project.uuid)

            if (varinatHolder === undefined){ // this is for new projects that are created
                varinatHolder = new VariantHolder(event.project.uuid);
                this.variantHolderMap.set(event.project.uuid, varinatHolder);
                console.log("Project "+event.project.uuid+" has been added to VariantManager")
            }

            this.currentVariantHolder = varinatHolder;

            this.generateUuidToNameMap()
            this.generateVariantGui();
            console.log("Project "+event.project.uuid+" has selected")
        })

        Blockbench.on("close_project", event => {
            this.currentVariantHolder = undefined;

            this.variantHolderMap.delete(event.project.uuid)
            console.log("Project "+event.project.uuid+" has been removed to VariantManager")
        })

        Blockbench.on("finish_edit", event => { // add
            let variant: Variant | undefined = this.currentVariantHolder?.variantMap.get(this.currentVariantHolder?.currentVariant);

            if (variant === undefined){
                return;
            }

            event.aspects.elements?.forEach( element => {

                if (!(element instanceof Cube)){
                    return;
                }

                let uvMap: CubeUvMap = {
                    north: element.faces["north"].texture,
                    east: element.faces["east"].texture,
                    south: element.faces["south"].texture,
                    west: element.faces["west"].texture,
                    up: element.faces["up"].texture,
                    down: element.faces["down"].texture,
                }

                variant.defaultMap.set(element.uuid, uvMap);
            })

            console.log("something has been finish_edit");
            this.checkCubes("add");
            this.generateUuidToNameMap()
        })

        Blockbench.on("undo", event => { // remove
            console.log("something has been undo");
            this.checkCubes("remove");
            this.generateUuidToNameMap();
            this.saveVariants();
        })

        Blockbench.on("redo", event => { // add
            console.log("something has been redo");
            this.checkCubes("add");
            this.generateUuidToNameMap()
        })

        VariantManager.initVariantPanel();
    }

    // adds new cubes to the default variant
    private checkCubes(flag: string){
        let variant: Variant | undefined = this.currentVariantHolder?.variantMap.get("default")

        if (variant === undefined){
            return; // error
        }
        
        Cube.all.forEach( cube => {
            if (flag === "add"){
                console.log("cube update")
                if (variant.defaultMap.has(cube.uuid)){
                    return
                }

                let uvMap: CubeUvMap = {
                    north: cube.faces["north"].texture,
                    east: cube.faces["east"].texture,
                    south: cube.faces["south"].texture,
                    west: cube.faces["west"].texture,
                    up: cube.faces["up"].texture,
                    down: cube.faces["down"].texture,
                }

                variant.defaultMap.set(cube.uuid, uvMap)
                console.log("added new cube")
            }
            else if (flag === "remove") {
                variant.defaultMap.delete(cube.uuid)
                console.log("removed new cube")
            }
        })
    }

    public setCurrentVariant(id: string){
        this.currentVariantHolder = this.variantHolderMap.get(id);
    }

    // this may be undefined
    public getCurrentVariantHolder(): VariantHolder | undefined {
        return this.currentVariantHolder;
    } 
    
    public static initVariantPanel() { 
        console.log("added custom panel1")
        const container = document.createElement('div'); 
        let app: ReturnType<typeof mount> | undefined; 

        const myCustomPanel = new Panel('texture_variants', { 
            name: 'Texture Variants', 
            icon: 'star', 
            condition: () => Format.id === "outmoded_template", 
            menu: [ 
                new Action('panel_refresh_btn', { 
                    name: 'Refresh Panel Data', 
                    icon: 'refresh', 
                    click: function () { } 
                }) 
            ], 
        }); 

        this.get().generateVariantGui();
        myCustomPanel.node.appendChild(container);
        // Add the missing props property here
        app = mount(VariantPanel, { 
            target: container,
        }); 
        console.log("added custom panel")
        return myCustomPanel; 
    }

        // Create and display the dialog
}  