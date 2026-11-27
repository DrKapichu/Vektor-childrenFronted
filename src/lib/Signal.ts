type CallWithTarget = {
    //call: Function; //() => void;
    call: (sender?: Object, args?: (any | undefined)[]) => void;
    target?: Object;
}
export class Signal {
    private list: CallWithTarget[] = [];
    private listOnce: CallWithTarget[] = [];
    dispatch(sender?: Object, args?: any, args2?: any, args3?: any) {
        // console.log("dispatch");
        for (const o of this.list) { o.call.apply(o.target, [sender, [args, args2, args3]]); } // o.target, [sender, args, args2, args3]); }

        for (const o of this.listOnce) { o.call.apply(o.target,  [sender, [args, args2, args3]]); } // [sender, args, args2, args3]); }
        this.listOnce = [];
    }
    add(callback: (sender?: Object, args?: any[]) => void, target?: object) { // (caller?: Object, ...params: any[]) => void {caller?: Object }
        this.list.push({call: callback, target: target});
    }
    addOnce(callback: (sender?: Object, args?: any[]) => void, target?: object) {
        this.listOnce.push({call: callback, target: target});
    }
    removeAll() {
        this.list = [];
        this.listOnce = [];
    }
    remove(callback: () => void, target?: object) {
    }
    dispose() {
        this.list = [];
        this.listOnce = [];
    }
}

// export class SignalT<T extends Object> {
//     private signal = new Signal();
//     add(callback: (sender?: T, args?: any[]) => void, target?: object) { // (caller?: Object, ...params: any[]) => void {caller?: Object }
//         const cb = (s?: Object, args?: any[]) => {
//             callback(s as T, args);
//         } 
//         this.signal.add(cb, target);
//     }
//     dispatch(sender?: T, args?: any, args2?: any, args3?: any) {
//         this.signal.dispatch(sender, args, args2, args3);
//     }
//     removeAll() {
//         this.signal.removeAll();
//     }
// }
