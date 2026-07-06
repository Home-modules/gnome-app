export function className(...classes: ([string, boolean|undefined]|string)[]) {
    return classes.filter(c=> c instanceof Array ? c[1] : true).map(c=> c instanceof Array ? c[0] : c)
}