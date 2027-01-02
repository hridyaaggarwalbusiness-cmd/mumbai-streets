from dataclasses import dataclass

@dataclass
class Design:
    height:float
    sex:str
    age:float
    mass:float
    muscle:float
    skull:str
    width:float
    cheek:float
    jaw:float
    nose:float
    bridge:float
    mouth:float
    eyes:float
    skin:int
    tint:str
    hair:int
    brow:int
    shirt:int
    shoe:int
    upper:str
    lower:str
    detail:str

people={
 'Jethalal':Design(1.70,'male',.29,.82,.07,'round',.36,.5,.34,.32,.22,.13,.07,0,'eac5b1',1,8,0,0,'168bde','29222a','moustache'),
 'Bhide':Design(1.73,'male',.32,.32,-.11,'rectangular',.14,.12,.27,.01,.07,-.24,-.09,1,'dcbca3',3,4,0,1,'a21c30','f0dfc3','spectacles'),
}
