// Diffuse first bounce on a city height field, plus equirectangular captures.
// Linear radiance throughout the solver. Alpha stores rooftop metres above grade.
#include <cmath>
#include <algorithm>
#include <cstdio>
using namespace std;
constexpr int N=3072;
constexpr float P=3.14159265359f, scale=N/5120.f;
struct Cell{unsigned char r,g,b,h;};
Cell field[N*N];
struct RGB{
 float r,g,b;
 RGB operator+(RGB a)const{return {r+a.r,g+a.g,b+a.b};}
 RGB operator*(float m)const{return {r*m,g*m,b*m};}
};
RGB albedo(Cell c){return RGB{float(c.r*c.r),float(c.g*c.g),float(c.b*c.b)}*(1.f/65025);}
struct Ray{float x,y,z;};
constexpr Ray sun={-.73f,.464f,-.50f};
unsigned char encode8(float v){return clamp(int(v*255+.5),0,255);}
void write(FILE*f,RGB a){fputc(encode8(a.r),f);fputc(encode8(a.g),f);fputc(encode8(a.b),f);}
bool lit(float x,float y,float z){
 for(int i=0;i<68;++i){
   x+=sun.x;z+=sun.z;y+=sun.y/scale;
   if(x<0||z<0||x>=N||z>=N)break;
   if(field[int(z)*N+int(x)].h>y)return false;
 }
 return true;
}
RGB trace(float x,float y,float z,Ray d,bool probe){
 const int n=probe?445:48;
 const float dy=d.y/scale;
 for(int k=1;k<n;k++){
   float X=x+d.x*k,Z=z+d.z*k,Y=y+dy*k;
   if(X<0||X>=N||Z<0||Z>=N)break;
   Cell a=field[int(Z)*N+int(X)];
   if(Y>a.h)continue;
   bool ground=Y<=0;
   bool faceX=int(X)!=int(X-d.x);
   float cosL=ground?sun.y:faceX?(d.x>0?-sun.x:sun.x):(d.z>0?-sun.z:sun.z);
   float direct=(cosL>0&&lit(X-d.x,Y+.65f,Z-d.z))?cosL:0;
   RGB rho=albedo(a);
   if(probe){
     if(!ground&&a.h>9&&fmod(Y,3.2f)>1.15f&&fmod((faceX?Z:X)/scale,3.f)<2.12f)
       rho=RGB{.06f,.12f,.16f}+rho*.13f;
     float haze=exp(-k*.005f);
     return rho*((.46f+direct*1.18f)*haze)+RGB{.76f,.69f,.62f}*(1-haze);
   }
   // Radiance returned by a diffuse wall under sky and unobstructed sunlight.
   return {rho.r*(.26f+direct*1.78f),rho.g*(.29f+direct*1.35f),rho.b*(.35f+direct*.99f)};
 }
 if(!probe)return {0,0,0};
 float c=max(0.f,d.x*sun.x+d.y*sun.y+d.z*sun.z);
 float h=clamp(d.y,0.f,1.f);
 return RGB{.91f,.76f,.59f}*(1-h)+RGB{.21f,.46f,.84f}*h+RGB{1,.71f,.39f}*powf(c,87.f);
}
int main(){
 auto f=fopen("field","rb"); if(fread(field,4,N*N,f)!=N*N)return 1;fclose(f);
 Ray rays[32];
 for(int i=0;i<32;i++){
   float a=i*2.39996323f,r=sqrtf((i+.5f)/32);
   rays[i]={cosf(a)*r,sqrtf(1-r*r),sinf(a)*r};
 }
 f=fopen("light","wb");
 for(int z=0;z<N;z++)for(int x=0;x<N;x++){
   auto a=field[z*N+x];RGB total={};
   if(a.h)total=albedo(a)*.19f;
   else {
     for(auto d:rays) total=total+trace(x+.5f,1.f,z+.5f,d,false);
     total=total*(1.f/32);
   }
   write(f,total*2.55f);
 }
 fclose(f);
 auto sites=fopen("sites","r");
 for(int i=0;i<12;i++){
   float x,z;
   if(fscanf(sites,"%f%f",&x,&z)!=2)return 1;
   char name[30];sprintf(name,"%d",i);f=fopen(name,"wb");
   for(int v=0;v<384;v++)for(int u=0;u<768;u++){
     float az=((u+.5f)/768-.5f)*2*P,el=(.5f-(v+.5f)/384)*P;
     Ray d={cosf(el)*cosf(az),sinf(el),cosf(el)*sinf(az)};
     auto col=trace(N/2+x*scale,3.2f,N/2+z*scale,d,true);
     write(f,{sqrtf(col.r),sqrtf(col.g),sqrtf(col.b)});
   }
   fclose(f);
 }
 fclose(sites);
}
