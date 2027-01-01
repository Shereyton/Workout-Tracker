const {plates,target,recipe,unitInfo}=require('../repdeck/math');
test('standard 215 lb and empty bars',()=>{
 expect(plates(215,'lb',45)).toEqual([{size:45,count:1},{size:35,count:1},{size:5,count:1}]);
 expect(plates(45,'lb',45)).toEqual([]);
 expect(plates(216,'lb',45)).toBeNull();
 expect(plates(15,'kg',20)).toBeNull();
});
test.each(['kg','lb'])('balanced loading throughout %s range',u=>{
 const {bar,step,max}=unitInfo[u];
 for(let total=bar;total<=max;total+=step)
   expect(plates(total,u,bar).reduce((n,p)=>n+2*p.count*p.size,bar)).toBe(total);
});
test('rep estimates and progression use the reference rounding',()=>{
 expect(Array.from({length:9},(_,i)=>target(200,i+2,'lb'))).toEqual([190,185,180,175,170,165,160,155,150]);
 expect(recipe(200,'lb')).toEqual({weight:150,next:155});
 expect(recipe(100,'kg')).toEqual({weight:75,next:77.5});
});
